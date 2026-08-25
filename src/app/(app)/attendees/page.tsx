import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import Link from "next/link";
import { Chip } from "@/components/ui";
import { prettyEnum, stChip } from "@/lib/status";
import { Icons } from "@/components/icons";
import { AddContactButton } from "@/components/crm/AddContactButton";

export default async function AttendeesPage({ searchParams }: { searchParams: Promise<{ segment?: string }> }) {
  const session = await requireSession();
  const segment = (await searchParams).segment;
  const contacts = await prisma.contact.findMany({
    where: { workspaceId: session.user.workspaceId },
    include: { _count: { select: { registrations: true } }, tags: { include: { tag: true } } },
    orderBy: { leadScore: "desc" },
  });
  const shown = segment
    ? contacts.filter((c) => {
        const needle = segment.toLowerCase();
        return (
          c.segmentLabel.toLowerCase() === needle ||
          prettyEnum(c.segmentLabel).toLowerCase() === needle ||
          needle.includes(c.segmentLabel.toLowerCase())
        );
      })
    : contacts;
  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ fontSize: 13, color: "var(--text-3)" }}>{shown.length} contacts in this workspace</div>
        <AddContactButton />
      </div>
      <div className="card" style={{ overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: "var(--surface-2)", textAlign: "left" }}>
              <th className="th">Contact</th>
              <th className="th">Company</th>
              <th className="th">Segment</th>
              <th className="th">Consent</th>
              <th className="th" style={{ textAlign: "right" }}>Score</th>
              <th className="th" style={{ textAlign: "right" }}>Events</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.id} style={{ borderTop: "1px solid var(--border)" }}>
                <td style={{ padding: "11px 14px" }}>
                  <Link href={`/attendees/${c.id}`} style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text)" }}>
                    <span style={{ width: 30, height: 30, borderRadius: "50%", background: c.avatarColor, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>{c.initials}</span>
                    <div>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      <div style={{ fontSize: 11, color: "var(--text-3)" }}>{c.email}</div>
                    </div>
                  </Link>
                </td>
                <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{c.company}</td>
                <td style={{ padding: "11px 14px" }}><Chip tone={stChip(c.segmentLabel)}>{prettyEnum(c.segmentLabel)}</Chip></td>
                <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{prettyEnum(c.consent)}</td>
                <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{c.leadScore}</td>
                <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{c._count.registrations}</td>
                <td style={{ padding: "11px 14px", textAlign: "right", color: "var(--text-3)" }}>{Icons.more({ size: 16 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
