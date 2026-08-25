import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { Chip } from "@/components/ui";
import { actionChip, prettyEnum } from "@/lib/status";
import { relative } from "@/lib/format";
import { AuditFilters } from "@/components/audit/AuditFilters";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; user?: string; action?: string; resource?: string }>;
}) {
  const session = await requireSession();
  const sp = await searchParams;
  const logs = await prisma.auditLog.findMany({
    where: {
      workspaceId: session.user.workspaceId,
      ...(sp.user && sp.user !== "All users" ? { actorName: sp.user } : {}),
      ...(sp.action && sp.action !== "All actions" ? { action: sp.action } : {}),
      ...(sp.resource && sp.resource !== "All resources" ? { resource: sp.resource } : {}),
      ...(sp.q
        ? {
            OR: [
              { actorName: { contains: sp.q, mode: "insensitive" } },
              { details: { contains: sp.q, mode: "insensitive" } },
              { resource: { contains: sp.q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const all = await prisma.auditLog.findMany({
    where: { workspaceId: session.user.workspaceId },
    select: { actorName: true, action: true, resource: true },
  });
  return (
    <div className="page-wide">
      <AuditFilters
        q={sp.q ?? ""}
        users={[...new Set(all.map((a) => a.actorName))]}
        actions={[...new Set(all.map((a) => a.action))]}
        resources={[...new Set(all.map((a) => a.resource))]}
      />
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)", fontSize: 12, color: "var(--text-3)" }}>
          <b style={{ color: "var(--text-2)" }}>{logs.length}</b> events
        </div>
        {logs.length === 0 ? (
          <div style={{ padding: 56, textAlign: "center" }}>
            <div style={{ fontWeight: 600 }}>No matching log entries</div>
            <div style={{ fontSize: 12.5, color: "var(--text-3)", marginTop: 5 }}>No events match your current search and filters.</div>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: "var(--surface-2)", textAlign: "left" }}>
                <th className="th">User</th>
                <th className="th">Action</th>
                <th className="th">Resource</th>
                <th className="th">Details</th>
                <th className="th">IP / device</th>
                <th className="th">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((a) => (
                <tr key={a.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "11px 14px", fontWeight: 600 }}>{a.actorName}</td>
                  <td style={{ padding: "11px 14px" }}><Chip tone={actionChip(a.action)}>{prettyEnum(a.action)}</Chip></td>
                  <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{a.resource}</td>
                  <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{a.details}</td>
                  <td style={{ padding: "11px 14px", color: "var(--text-3)" }} className="mono">{a.ip}</td>
                  <td style={{ padding: "11px 14px", color: "var(--text-2)" }} className="mono">{relative(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
