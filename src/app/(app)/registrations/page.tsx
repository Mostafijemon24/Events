import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { RegistrationsTable } from "@/components/registrations/RegistrationsTable";
import { fmtDate } from "@/lib/format";

export default async function RegistrationsPage() {
  const session = await requireSession();
  const rows = await prisma.registration.findMany({
    where: { event: { workspaceId: session.user.workspaceId } },
    include: { contact: true, event: true, ticketType: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    <div className="page-wide">
      <RegistrationsTable
      rows={rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.contact.name,
        email: r.contact.email,
        initials: r.contact.initials,
        avBg: r.contact.avatarColor,
        ticket: r.ticketType.name,
        pay: r.paymentStatus,
        att: r.attendance,
        status: r.status,
        date: fmtDate(r.createdAt),
        event: r.event.name,
      }))}
    />
    </div>
  );
}
