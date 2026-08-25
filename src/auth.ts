import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { RoleKey } from "@prisma/client";

const useOauth = Boolean(process.env.AUTH_GOOGLE_ID || process.env.AUTH_GITHUB_ID);

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Credentials + Prisma adapter together often fail sign-in. JWT-only unless OAuth is configured.
  ...(useOauth ? { adapter: PrismaAdapter(prisma) } : {}),
  session: { strategy: "jwt" },
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "")
          .trim()
          .toLowerCase();
        const password = String(credentials?.password ?? "");
        if (!email || !password) return null;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;
        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    }),
    ...(process.env.AUTH_GOOGLE_ID
      ? [
          Google({
            clientId: process.env.AUTH_GOOGLE_ID,
            clientSecret: process.env.AUTH_GOOGLE_SECRET,
          }),
        ]
      : []),
    ...(process.env.AUTH_GITHUB_ID
      ? [
          GitHub({
            clientId: process.env.AUTH_GITHUB_ID,
            clientSecret: process.env.AUTH_GITHUB_SECRET,
          }),
        ]
      : []),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        const membership = await prisma.membership.findFirst({
          where: { userId: user.id, status: "ACTIVE" },
          include: { role: true, workspace: true, user: true },
          orderBy: { createdAt: "asc" },
        });
        if (membership) {
          token.workspaceId = membership.workspaceId;
          token.role = membership.role.key;
          token.roleName = membership.role.name;
          token.workspaceName = membership.workspace.name;
          token.workspaceInitials = membership.workspace.initials;
          token.initials = membership.user.initials ?? "AR";
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.workspaceId = (token.workspaceId as string) ?? "";
        session.user.role = (token.role as RoleKey) ?? "VIEWER";
        session.user.roleName = (token.roleName as string) ?? "Viewer";
        session.user.workspaceName = (token.workspaceName as string) ?? "";
        session.user.workspaceInitials = (token.workspaceInitials as string) ?? "NX";
        session.user.initials = (token.initials as string) ?? "AR";
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (!user.id) return;
      try {
        const membership = await prisma.membership.findFirst({
          where: { userId: user.id },
        });
        if (membership) {
          await prisma.auditLog.create({
            data: {
              workspaceId: membership.workspaceId,
              userId: user.id,
              actorName: user.name ?? user.email ?? "User",
              action: "Logged in",
              resource: "Session",
              details: "SSO / credentials",
              ip: "local",
              device: "Web",
            },
          });
          await prisma.user.update({
            where: { id: user.id },
            data: { lastActiveAt: new Date() },
          });
        }
      } catch (err) {
        console.error("[auth] signIn audit failed", err);
      }
    },
  },
});
