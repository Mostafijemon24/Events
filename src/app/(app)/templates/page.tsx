import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import Link from "next/link";

export default async function TemplatesPage() {
  const session = await requireSession();
  const pages = await prisma.industryPage.findMany({ where: { workspaceId: session.user.workspaceId } });
  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "26px 24px 60px" }} className="fade-up">
      <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-.4px" }}>Industry page templates</div>
      <div style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 22, maxWidth: 560 }}>Ready-to-launch public booking pages, each with its own layout and theme.</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
        {pages.map((p) => {
          const content = p.content as { tagline?: string };
          return (
            <Link key={p.id} href={`/templates/${p.slug}`} className="card" style={{ overflow: "hidden", color: "var(--text)" }}>
              <div style={{ height: 88, background: `linear-gradient(135deg,${p.accent},${p.accent}cc)`, position: "relative" }}>
                <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(135deg,rgba(255,255,255,.08) 0 2px,transparent 2px 20px)" }} />
              </div>
              <div style={{ padding: "14px 16px" }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{p.label}</div>
                <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 9, lineHeight: 1.5 }}>{content.tagline}</div>
                <div style={{ marginTop: 12, fontSize: 12, fontWeight: 600, color: p.accent }}>Open template →</div>
                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 6 }}>/p/{p.slug}</div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
