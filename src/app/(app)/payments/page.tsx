import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { PaymentsTable } from "@/components/payments/PaymentsTable";
import { fmtDate, money } from "@/lib/format";

export default async function PaymentsPage() {
  const session = await requireSession();
  const payments = await prisma.payment.findMany({
    where: { order: { event: { workspaceId: session.user.workspaceId } } },
    include: { order: { include: { event: true } } },
    orderBy: { createdAt: "desc" },
    take: 80,
  });
  const total = payments.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amountCents, 0);
  return (
    <div className="page">
      <div className="card" style={{ padding: 16, marginBottom: 16, display: "flex", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 11, color: "var(--text-3)" }}>Collected</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{money(total)}</div>
        </div>
        <div style={{ fontSize: 12, color: "var(--text-2)" }}>{payments.length} transactions</div>
      </div>
      <PaymentsTable
        rows={payments.map((p) => ({
          id: p.id,
          ref: p.processorRef ?? p.id.slice(0, 8),
          event: p.order.event.name,
          payer: p.order.name,
          method: `${p.method}${p.last4 ? ` · ${p.last4}` : ""}`,
          amount: money(p.amountCents),
          status: p.status,
          date: fmtDate(p.createdAt),
        }))}
      />
    </div>
  );
}
