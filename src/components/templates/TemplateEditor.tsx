"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Content = {
  org: string;
  name: string;
  tagline: string;
  meta: string[];
  about: string[];
  svcLabel: string;
  teamLabel: string;
  services: { name: string; desc: string; price: string; dur: string }[];
  team: { name: string; role: string; init: string }[];
  faqs: { q: string; a: string }[];
};

export function TemplateEditor({
  page,
  publicMode = false,
}: {
  page: { id: string; slug: string; label: string; layout: string; accent: string; soft: string; content: unknown; heroImageUrl: string | null };
  publicMode?: boolean;
}) {
  const c0 = page.content as Content;
  const [edit, setEdit] = useState(false);
  const [content, setContent] = useState(c0);
  const [svc, setSvc] = useState(0);
  const [date, setDate] = useState(0);
  const [time, setTime] = useState("9:00 AM");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [hero, setHero] = useState(page.heroImageUrl);
  const router = useRouter();
  const dates = ["Mon 24", "Tue 25", "Wed 26", "Thu 27", "Fri 28"];
  const times = ["9:00 AM", "10:30 AM", "1:00 PM", "3:30 PM", "5:00 PM"];

  async function persist(next: Content) {
    setContent(next);
    await fetch(`/api/templates/${page.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: next }) });
  }

  if (confirm) {
    const s = content.services[svc]!;
    return (
      <div style={{ maxWidth: 500, margin: "0 auto", padding: "48px 24px", textAlign: "center" }}>
        <div style={{ width: 60, height: 60, borderRadius: "50%", background: page.soft, color: page.accent, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28 }}>✓</div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>Appointment requested</div>
        <div style={{ fontSize: 13, color: "var(--text-2)", marginTop: 6 }}>{content.org} will confirm your booking by email shortly.</div>
        <div className="card" style={{ overflow: "hidden", marginTop: 24, textAlign: "left" }}>
          <div style={{ background: page.accent, padding: "16px 20px", color: "#fff" }}>
            <div style={{ fontWeight: 700 }}>{s.name}</div>
            <div style={{ fontSize: 12, opacity: 0.85 }}>{content.org}</div>
          </div>
          <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 11, fontSize: 12.5 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "var(--text-3)" }}>Date</span><b>{dates[date]}</b></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "var(--text-3)" }}>Time</span><b>{time}</b></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "var(--text-3)" }}>Reference</span><b className="mono">{confirm}</b></div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <button type="button" className="btn-ghost" style={{ flex: 1, justifyContent: "center" }} onClick={() => setConfirm(null)}>Book another</button>
          <Link href="/templates" className="btn-ghost" style={{ flex: 1, justifyContent: "center" }}>{publicMode ? "Done" : "All templates"}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-up">
      <div style={{ display: "flex", justifyContent: "space-between", maxWidth: 1160, margin: "16px auto 0", padding: "0 24px" }}>
        <Link href={publicMode ? `/p/${page.slug}` : "/templates"} style={{ color: "var(--text-3)", fontWeight: 600, fontSize: 12.5 }}>{publicMode ? content.org : "← All templates"}</Link>
        {!publicMode && (
          <button type="button" className="btn-primary" onClick={() => setEdit((v) => !v)}>{edit ? "Done editing" : "Edit content"}</button>
        )}
      </div>
      {edit && (
        <div style={{ maxWidth: 1160, margin: "14px auto 0", padding: 16, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "var(--r-lg)" }}>
          <div style={{ fontWeight: 700, marginBottom: 12 }}>Edit page content — saves automatically</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><label className="label">Organization</label><input className="field" value={content.org} onChange={(e) => persist({ ...content, org: e.target.value })} /></div>
            <div><label className="label">Headline</label><input className="field" value={content.name} onChange={(e) => persist({ ...content, name: e.target.value })} /></div>
          </div>
          <div style={{ marginTop: 12 }}><label className="label">Tagline</label><textarea className="field" value={content.tagline} onChange={(e) => persist({ ...content, tagline: e.target.value })} /></div>
          <div style={{ marginTop: 12 }}>
            <label className="label">Hero image</label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const fd = new FormData();
                fd.append("file", file);
                const res = await fetch("/api/upload", { method: "POST", body: fd });
                const data = await res.json();
                setHero(data.url);
                await fetch(`/api/templates/${page.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ heroImageUrl: data.url }) });
              }}
            />
          </div>
        </div>
      )}
      <div style={{ maxWidth: 1160, margin: "14px auto 0", padding: "0 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", borderRadius: 18, overflow: "hidden", border: "1px solid var(--border)" }}>
          <div style={{ background: hero ? `center/cover url(${hero})` : `linear-gradient(135deg,${page.accent},${page.accent}cc)`, padding: "38px 34px", color: "#fff" }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", opacity: 0.85 }}>{content.org}</span>
            <div style={{ fontSize: 32, fontWeight: 800, marginTop: 10 }}>{content.name}</div>
            <div style={{ fontSize: 14, marginTop: 12, opacity: 0.88 }}>{content.tagline}</div>
          </div>
          <div style={{ background: "var(--surface)", padding: 28 }}>
            {content.meta.map((m) => (
              <div key={m} style={{ display: "flex", gap: 11, fontSize: 13, color: "var(--text-2)", marginBottom: 10 }}>{m}</div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ maxWidth: 1160, margin: "0 auto", padding: "28px 24px 60px", display: "grid", gridTemplateColumns: "1fr 340px", gap: 32 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>About</div>
          {content.about.map((p) => <p key={p} style={{ fontSize: 13.5, lineHeight: 1.65, color: "var(--text-2)" }}>{p}</p>)}
          <div style={{ fontSize: 16, fontWeight: 700, margin: "26px 0 12px" }}>{content.svcLabel}</div>
          {content.services.map((s, i) => (
            <div key={s.name} onClick={() => setSvc(i)} style={{ display: "flex", justifyContent: "space-between", padding: 14, border: `1px solid ${svc === i ? page.accent : "var(--border)"}`, borderRadius: "var(--r-lg)", marginBottom: 10, cursor: "pointer", background: svc === i ? page.soft : "var(--surface)" }}>
              <div>
                <div style={{ fontWeight: 600 }}>{s.name}</div>
                <div style={{ fontSize: 12, color: "var(--text-3)" }}>{s.desc}</div>
              </div>
              <div style={{ textAlign: "right" }}><div style={{ fontWeight: 700 }}>{s.price}</div><div style={{ fontSize: 11, color: "var(--text-3)" }}>{s.dur}</div></div>
            </div>
          ))}
          <div style={{ fontSize: 16, fontWeight: 700, margin: "26px 0 12px" }}>{content.teamLabel}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {content.team.map((m) => (
              <div key={m.name} className="card" style={{ padding: 13, display: "flex", gap: 12, alignItems: "center" }}>
                <span style={{ width: 36, height: 36, borderRadius: "50%", background: page.soft, color: page.accent, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{m.init}</span>
                <div><div style={{ fontWeight: 700 }}>{m.name}</div><div style={{ fontSize: 11.5, color: "var(--text-3)" }}>{m.role}</div></div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, margin: "26px 0 12px" }}>Common questions</div>
          {content.faqs.map((f, i) => (
            <div key={f.q} className="card" style={{ marginBottom: 10, overflow: "hidden" }}>
              <div onClick={() => setFaqOpen(faqOpen === i ? null : i)} style={{ padding: 14, cursor: "pointer", fontWeight: 600 }}>{f.q}</div>
              {faqOpen === i && <div style={{ padding: "0 14px 14px", fontSize: 12.5, color: "var(--text-2)" }}>{f.a}</div>}
            </div>
          ))}
        </div>
        <div className="card" style={{ position: "sticky", top: 22, overflow: "hidden" }}>
          <div style={{ padding: 16, borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontWeight: 700 }}>Book an appointment</div>
            <div style={{ fontSize: 11.5, color: "var(--text-3)" }}>No account needed · confirm in seconds</div>
          </div>
          <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ padding: 11, borderRadius: 9, background: page.soft, border: `1px solid ${page.accent}`, display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontWeight: 600 }}>{content.services[svc]?.name}</span>
              <span style={{ fontWeight: 700 }}>{content.services[svc]?.price}</span>
            </div>
            <div style={{ display: "flex", gap: 7 }}>
              {dates.map((d, i) => (
                <button key={d} type="button" onClick={() => setDate(i)} style={{ flex: 1, padding: 8, borderRadius: 8, border: `1px solid ${date === i ? page.accent : "var(--border)"}`, background: date === i ? page.soft : "var(--surface)", cursor: "pointer" }}>
                  <div style={{ fontSize: 10 }}>{d.split(" ")[0]}</div>
                  <div style={{ fontWeight: 700 }}>{d.split(" ")[1]}</div>
                </button>
              ))}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {times.map((t) => (
                <button key={t} type="button" onClick={() => setTime(t)} style={{ padding: "6px 10px", borderRadius: 8, border: `1px solid ${time === t ? page.accent : "var(--border)"}`, background: time === t ? page.soft : "var(--surface)", cursor: "pointer", fontSize: 12 }}>{t}</button>
              ))}
            </div>
            <label className="label">Name</label>
            <input className="field" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your name" />
            <label className="label">Email</label>
            <input className="field" type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} placeholder="you@company.com" />
            <button
              type="button"
              className="btn-primary-full"
              style={{ background: page.accent }}
              onClick={async () => {
                const res = await fetch("/api/appointments", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    pageId: page.id,
                    service: content.services[svc],
                    date: dates[date],
                    time,
                    name: guestName,
                    email: guestEmail || undefined,
                  }),
                });
                const data = await res.json();
                setConfirm(data.code);
                router.refresh();
              }}
            >
              Confirm booking
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
