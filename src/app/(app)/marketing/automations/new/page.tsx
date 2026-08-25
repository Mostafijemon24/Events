"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AutomationBuilderPage() {
  const [name, setName] = useState("Registration confirmation journey");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const nodes = [
    { kind: "Trigger", title: "New registration", accent: "var(--primary)", bg: "var(--primary-soft)" },
    { kind: "Email", title: "Send confirmation", accent: "#6f6be0", bg: "#eef0fb" },
    { kind: "Wait", title: "Wait 1 day", accent: "var(--warning)", bg: "var(--warning-soft)" },
  ];
  return (
    <div style={{ display: "flex", height: "100%" }}>
      <div style={{ width: 200, borderRight: "1px solid var(--border)", background: "var(--surface)", padding: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 10 }}>Blocks</div>
        {["Trigger", "Send email", "Wait", "Condition", "Update segment"].map((p) => (
          <div key={p} style={{ border: "1px solid var(--border)", borderRadius: 9, padding: "10px 11px", marginBottom: 8, background: "var(--surface-2)", fontSize: 12, fontWeight: 600 }}>{p}</div>
        ))}
        <label className="label" style={{ marginTop: 16 }}>Name</label>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
        <button
          type="button"
          className="btn-primary-full"
          style={{ marginTop: 14 }}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await fetch("/api/automations", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name,
                trigger: "REGISTRATION",
                steps: [
                  { kind: "email", title: "Send confirmation", config: { subject: "You're registered", body: "<p>See you at the event.</p>" } },
                  { kind: "wait", title: "Wait 1 day", config: { hours: 24 } },
                ],
              }),
            });
            router.push("/marketing?tab=automations");
          }}
        >
          {busy ? "Saving…" : "Activate automation"}
        </button>
      </div>
      <div style={{ flex: 1, background: "var(--bg)", backgroundImage: "radial-gradient(var(--border) 1px,transparent 1px)", backgroundSize: "22px 22px", padding: 32 }}>
        <div style={{ maxWidth: 560, margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center" }}>
          {nodes.map((n) => (
            <div key={n.title} style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div className="card" style={{ width: 340, padding: "13px 15px", borderLeft: `3px solid ${n.accent}` }}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", color: n.accent }}>{n.kind}</div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{n.title}</div>
              </div>
              <div style={{ width: 2, height: 24, background: "var(--border-strong)" }} />
            </div>
          ))}
          <div style={{ width: 340, background: "var(--warning-soft)", border: "1px solid var(--warning)", borderRadius: 11, padding: 13 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "var(--warning)" }}>CONDITION</div>
            <div style={{ fontWeight: 600 }}>Payment received?</div>
          </div>
        </div>
      </div>
    </div>
  );
}
