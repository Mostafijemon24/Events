import { prisma } from "@/lib/prisma";

export async function audit(opts: {
  workspaceId: string;
  userId?: string | null;
  actorName: string;
  action: string;
  resource: string;
  details: string;
  ip?: string;
  device?: string;
}) {
  await prisma.auditLog.create({
    data: {
      workspaceId: opts.workspaceId,
      userId: opts.userId ?? undefined,
      actorName: opts.actorName,
      action: opts.action,
      resource: opts.resource,
      details: opts.details,
      ip: opts.ip ?? "app",
      device: opts.device ?? "Web",
    },
  });
}

export async function notify(opts: {
  workspaceId: string;
  userId?: string | null;
  title: string;
  text: string;
  kind: string;
  href?: string;
}) {
  await prisma.notification.create({
    data: {
      workspaceId: opts.workspaceId,
      userId: opts.userId ?? undefined,
      title: opts.title,
      text: opts.text,
      kind: opts.kind,
      href: opts.href,
    },
  });
}
