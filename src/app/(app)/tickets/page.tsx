import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { money, num } from "@/lib/format";
import { TicketSaleToggle } from "@/components/tickets/TicketSaleToggle";

export default async function TicketsPage() {
  const session = await requireSession();
  const tickets = await prisma.ticketType.findMany({
    where: { event: { workspaceId: session.user.workspaceId } },
    include: { event: true, _count: { select: { registrations: true } } },
    orderBy: [{ eventId: "asc" }, { sortOrder: "asc" }],
  });
  return (
    <div className="page">
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: "14px 18px", fontWeight: 600, borderBottom: "1px solid var(--border)" }}>Ticket types</div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: "var(--surface-2)", textAlign: "left" }}>
              <th className="th">Ticket</th>
              <th className="th">Event</th>
              <th className="th" style={{ textAlign: "right" }}>Price</th>
              <th className="th" style={{ textAlign: "right" }}>Sold</th>
              <th className="th" style={{ textAlign: "right" }}>Capacity</th>
              <th className="th">Status</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id} style={{ borderTop: "1px solid var(--border)" }}>
                <td style={{ padding: "11px 14px", fontWeight: 600 }}>{t.name}</td>
                <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{t.event.name}</td>
                <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{money(t.priceCents)}</td>
                <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{num(t.soldCount)}</td>
                <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{num(t.capacity)}</td>
                <td style={{ padding: "11px 14px" }}><TicketSaleToggle id={t.id} onSale={t.onSale} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
