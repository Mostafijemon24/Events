import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { audit, notify } from "@/lib/audit";
import { sendTemplatedEmail } from "@/lib/email";
import { initials } from "@/lib/format";
import type { RoleKey } from "@prisma/client";

const schema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  role: z.enum(["OWNER", "EVENT_MANAGER", "MARKETING", "CHECKIN_STAFF", "VIEWER"]),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "OWNER" && session.user.role !== "EVENT_MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid invite" }, { status: 400 });

  const role = await prisma.role.findUnique({
    where: { workspaceId_key: { workspaceId: session.user.workspaceId, key: parsed.data.role as RoleKey } },
  });
  if (!role) return NextResponse.json({ error: "Role missing" }, { status: 400 });

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  const tempPassword = existing ? null : nanoid(12);
  const user =
    existing ??
    (await prisma.user.create({
      data: {
        email,
        name: parsed.data.name,
        passwordHash: await bcrypt.hash(tempPassword!, 10),
        initials: initials(parsed.data.name),
      },
    }));

  await prisma.membership.upsert({
    where: { workspaceId_userId: { workspaceId: session.user.workspaceId, userId: user.id } },
    update: { roleId: role.id, status: "INVITED" },
    create: {
      workspaceId: session.user.workspaceId,
      userId: user.id,
      roleId: role.id,
      status: "INVITED",
    },
  });

  await sendTemplatedEmail({
    workspaceId: session.user.workspaceId,
    toEmail: email,
    toName: parsed.data.name,
    subject: `You're invited to ${session.user.workspaceName}`,
    html: tempPassword
      ? `<p>You've been invited as ${role.name}. Sign in at Events AI with this email. Temporary password: <code>${tempPassword}</code></p>`
      : `<p>You've been added to ${session.user.workspaceName} as ${role.name}. Sign in with your existing password.</p>`,
  });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Invited",
    resource: "User",
    details: email,
  });
  await notify({
    workspaceId: session.user.workspaceId,
    title: "Team invite sent",
    text: `— ${parsed.data.name} · ${role.name}`,
    kind: "event",
    href: "/settings",
  });
  return NextResponse.json({ ok: true });
}
