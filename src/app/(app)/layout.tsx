import type { ReactNode } from "react";
import { requireSession } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/shell/AppShell";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  const workspaceId = session.user.workspaceId;

  const [notifications, pendingRegs, activeCampaigns] = await Promise.all([
    prisma.notification.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.registration.count({
      where: { event: { workspaceId }, status: { in: ["PENDING", "WAITLIST"] } },
    }),
    prisma.campaign.count({
      where: { workspaceId, status: { in: ["SENDING", "SCHEDULED"] } },
    }),
  ]);

  return (
    <AppShell
      user={{
        name: session.user.name ?? "Account",
        email: session.user.email ?? "",
        initials: session.user.initials,
        roleName: session.user.roleName,
        workspaceName: session.user.workspaceName,
        workspaceInitials: session.user.workspaceInitials,
      }}
      notifications={notifications.map((n) => ({
        id: n.id,
        title: n.title,
        text: n.text,
        kind: n.kind,
        href: n.href,
        read: n.read,
        createdAt: n.createdAt.toISOString(),
      }))}
      badges={{ registrations: pendingRegs, marketing: activeCampaigns }}
    >
      {children}
    </AppShell>
  );
}
