import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import Link from "next/link";
import { num } from "@/lib/format";
import { Icons } from "@/components/icons";

export default async function AudiencePage() {
  const session = await requireSession();
  const [segments, tags, contacts] = await Promise.all([
    prisma.segment.findMany({ where: { workspaceId: session.user.workspaceId } }),
    prisma.tag.findMany({ where: { workspaceId: session.user.workspaceId }, include: { _count: { select: { contacts: true } } } }),
    prisma.contact.findMany({ where: { workspaceId: session.user.workspaceId }, orderBy: { leadScore: "desc" }, take: 8 }),
  ]);
  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{ fontWeight: 600 }}>Dynamic segments</div>
        <Link href="/audience/segments/new" className="btn-primary">{Icons.plus({ size: 15 })} Build segment</Link>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 18 }}>
        {segments.map((s) => (
          <Link key={s.id} href={`/attendees?segment=${encodeURIComponent(s.name)}`} className="card" style={{ padding: "15px 16px", color: "var(--text)" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 600, color: "var(--success)" }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)", animation: "livedot 2s infinite" }} />
                Live
              </span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-.6px", marginTop: 8 }}>{num(s.memberCount)}</div>
            <div style={{ marginTop: 9, paddingTop: 9, borderTop: "1px dashed var(--border)", fontSize: 11, color: "var(--text-2)" }}>{s.criteria}</div>
          </Link>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>Tags</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {tags.map((t) => (
              <span key={t.id} className="chip" style={{ background: "var(--surface-3)", color: t.color }}>
                {t.name} · {t._count.contacts}
              </span>
            ))}
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>Lead scoring</div>
          {contacts.map((c) => (
            <Link key={c.id} href={`/attendees/${c.id}`} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 12.5, color: "var(--text)" }}>
              <span>{c.name}</span>
              <span className="mono" style={{ fontWeight: 700 }}>{c.leadScore}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
