import type { RoleKey } from "@prisma/client";
import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      workspaceId: string;
      role: RoleKey;
      roleName: string;
      workspaceName: string;
      workspaceInitials: string;
      initials: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    workspaceId?: string;
    role?: RoleKey;
    roleName?: string;
    workspaceName?: string;
    workspaceInitials?: string;
    initials?: string;
  }
}
