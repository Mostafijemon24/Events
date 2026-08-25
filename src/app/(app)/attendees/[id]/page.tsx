import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { notFound } from "next/navigation";
import { Chip } from "@/components/ui";
import { attChip, prettyEnum, stChip, ticketChip } from "@/lib/status";
import { fmtDateLong } from "@/lib/format";
import { ContactNotes } from "@/components/crm/ContactNotes";

export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { id } = await params;
  const c = await prisma.contact.findFirst({
    where: { id, workspaceId: session.user.workspaceId },
    include: { registrations: { include: { event: true, ticketType: true }, orderBy: { createdAt: "desc" } }, tags: { include: { tag: true } } },
  });
  if (!c) notFound();
  return (
    <div className="page" style={{ maxWidth: 1100 }}>
      <div className="card" style={{ padding: 22, display: "flex", gap: 16, alignItems: "center", marginBottom: 16 }}>
        <span style={{ width: 56, height: 56, borderRadius: "50%", background: c.avatarColor, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 18 }}>{c.initials}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{c.name}</div>
          <div style={{ color: "var(--text-3)", fontSize: 13 }}>{c.email} · {c.company} · {c.title}</div>
        </div>
        <Chip tone={stChip(c.segmentLabel)}>{prettyEnum(c.segmentLabel)}</Chip>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, color: "var(--text-3)" }}>Lead score</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{c.leadScore}</div>
        </div>
      </div>
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: "14px 18px", fontWeight: 600, borderBottom: "1px solid var(--border)" }}>Registrations</div>
        {c.registrations.map((r) => (
          <div key={r.id} style={{ display: "flex", gap: 12, padding: "12px 18px", borderBottom: "1px solid var(--border)", alignItems: "center" }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{r.event.name}</div>
              <div style={{ fontSize: 11, color: "var(--text-3)" }}>{fmtDateLong(r.createdAt)} · {r.code}</div>
            </div>
            <Chip tone={ticketChip(r.ticketType.name)}>{r.ticketType.name}</Chip>
            <Chip tone={attChip(r.attendance)}>{prettyEnum(r.attendance)}</Chip>
          </div>
        ))}
      </div>
      {c.tags.length > 0 && (
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          {c.tags.map((t) => (
            <span key={t.tagId} className="chip" style={{ background: "var(--surface-3)", color: t.tag.color }}>{t.tag.name}</span>
          ))}
        </div>
      )}
      <ContactNotes id={c.id} notes={c.notes ?? ""} />
    </div>
  );
}
