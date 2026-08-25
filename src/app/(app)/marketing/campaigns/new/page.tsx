"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

const STEPS = ["Audience", "Goal", "Design", "Review", "Schedule", "Send"];

export default function CampaignBuilderPage() {
  return (
    <Suspense fallback={<div className="page">Loading campaign…</div>}>
      <CampaignBuilder />
    </Suspense>
  );
}

function CampaignBuilder() {
  const [step, setStep] = useState(2);
  const [name, setName] = useState("Tech Summit confirmation");
  const [subject, setSubject] = useState("🎟 Your Tech Summit pass is confirmed");
  const [preview, setPreview] = useState("See you Sep 14 in San Francisco");
  const [html, setHtml] = useState("<p>Hi {{first_name}},</p><p>You're confirmed for {{event}}. Bring {{ticket}} and your QR at the door.</p>");
  const [goal, setGoal] = useState("Drive check-in");
  const [audience, setAudience] = useState("All subscribed contacts");
  const [when, setWhen] = useState("Send now");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  const sp = useSearchParams();

  useEffect(() => {
    const tid = sp.get("template");
    if (!tid) return;
    fetch(`/api/email-templates/${tid}`)
      .then((r) => r.json())
      .then((t) => {
        if (!t?.id) return;
        setName(t.name);
        if (t.subject) setSubject(t.subject);
        if (t.htmlBody) setHtml(t.htmlBody);
      });
  }, [sp]);

  async function saveAndSend() {
    setBusy(true);
    const created = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, subject, previewText: preview, htmlBody: html }),
    }).then((r) => r.json());
    if (!created.id) {
      setBusy(false);
      setMsg("Could not create campaign");
      return;
    }
    const sent = await fetch(`/api/campaigns/${created.id}/send`, { method: "POST" }).then((r) => r.json());
    setBusy(false);
    setMsg(`Sent to ${sent.sent ?? 0} contacts`);
    setTimeout(() => router.push("/marketing"), 900);
  }

  return (
    <div>
      <div style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)", padding: "18px 24px" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto", display: "flex", gap: 8, fontSize: 12.5, flexWrap: "wrap" }}>
          {STEPS.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(i)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                border: "none",
                background: "transparent",
                cursor: "pointer",
                fontFamily: "inherit",
                fontSize: 12.5,
                color: i === step ? "var(--text)" : "var(--text-3)",
                fontWeight: i === step ? 600 : 500,
              }}
            >
              <span style={{ width: 26, height: 26, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, background: i === step ? "var(--primary)" : i < step ? "var(--success)" : "var(--surface-3)", color: i <= step ? "#fff" : "var(--text-3)" }}>{i + 1}</span>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div style={{ maxWidth: 1000, margin: "0 auto", padding: 24, display: "grid", gridTemplateColumns: "1fr 300px", gap: 20 }}>
        <div className="card" style={{ padding: 22 }}>
          {step === 0 && (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Audience</div>
              <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 18 }}>Who should receive this campaign.</div>
              <label className="label">Segment</label>
              <input className="field" value={audience} onChange={(e) => setAudience(e.target.value)} />
            </>
          )}
          {step === 1 && (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Goal</div>
              <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 18 }}>What this send should accomplish.</div>
              <label className="label">Campaign goal</label>
              <input className="field" value={goal} onChange={(e) => setGoal(e.target.value)} />
            </>
          )}
          {step === 2 && (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Design your email</div>
              <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 18 }}>Compose and send to subscribed contacts (or a segment).</div>
              <label className="label">Campaign name</label>
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, margin: "16px 0" }}>
                <div><label className="label">Subject line</label><input className="field" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
                <div><label className="label">Preview text</label><input className="field" value={preview} onChange={(e) => setPreview(e.target.value)} /></div>
              </div>
              <label className="label">HTML body</label>
              <textarea className="field" style={{ minHeight: 140 }} value={html} onChange={(e) => setHtml(e.target.value)} />
              <div style={{ border: "1px solid var(--border)", borderRadius: 11, overflow: "hidden", marginTop: 16 }}>
                <div style={{ height: 60, background: "linear-gradient(135deg,#6e6af0,#4b47c4)", display: "flex", alignItems: "center", padding: "0 18px", color: "#fff", fontWeight: 700 }}>Events AI</div>
                <div style={{ padding: 18, fontSize: 13, color: "var(--text-2)" }} dangerouslySetInnerHTML={{ __html: html }} />
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Review</div>
              <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 18 }}>Confirm the live send details.</div>
              {[["Campaign", name], ["Subject", subject], ["Audience", audience], ["Goal", goal], ["Schedule", when]].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--border)", fontSize: 12.5 }}>
                  <span style={{ color: "var(--text-3)" }}>{k}</span>
                  <span style={{ fontWeight: 600 }}>{v}</span>
                </div>
              ))}
            </>
          )}
          {step === 4 && (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Schedule</div>
              <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 18 }}>Send immediately or keep as a draft send-now.</div>
              {["Send now", "Send in 1 hour"].map((o) => (
                <button key={o} type="button" className="btn-ghost" onClick={() => setWhen(o)} style={{ display: "block", width: "100%", textAlign: "left", marginBottom: 8, borderColor: when === o ? "var(--primary)" : undefined, color: when === o ? "var(--primary)" : undefined }}>{o}</button>
              ))}
            </>
          )}
          {step === 5 && (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Send</div>
              <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 18 }}>This emails subscribed contacts in the workspace (or the selected segment).</div>
              <div className="card" style={{ padding: 14, background: "var(--surface-2)" }}>
                <div style={{ fontWeight: 600 }}>{subject}</div>
                <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>{audience} · {when}</div>
              </div>
            </>
          )}
          {msg && <div style={{ marginTop: 12, color: "var(--success)", fontSize: 12.5, fontWeight: 600 }}>{msg}</div>}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 22 }}>
            {step === 0 ? <Link href="/marketing" className="btn-ghost">← Back</Link> : <button type="button" className="btn-ghost" onClick={() => setStep((s) => Math.max(0, s - 1))}>← Back</button>}
            {step < 5 ? (
              <button className="btn-primary" type="button" onClick={() => setStep((s) => s + 1)}>Continue</button>
            ) : (
              <button className="btn-primary" type="button" disabled={busy} onClick={saveAndSend}>{busy ? "Sending…" : "Send campaign"}</button>
            )}
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 10 }}>Personalization</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {["{{first_name}}", "{{event}}", "{{ticket}}", "{{qr_code}}"].map((v) => (
              <span key={v} className="mono" style={{ fontSize: 11, background: "var(--primary-soft)", color: "var(--primary)", padding: "4px 8px", borderRadius: 6, border: "1px solid var(--primary-border)" }}>{v}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
