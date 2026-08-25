"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function OrgForm({
  initial,
}: {
  initial: { name: string; timezone: string; currency: string; billingAddress: string; fromName: string; fromEmail: string };
}) {
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  async function save() {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 1600);
  }

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div>
          <label className="label">Organization name</label>
          <input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label className="label">Default timezone</label>
          <input className="field" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
        </div>
        <div>
          <label className="label">Default currency</label>
          <input className="field" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
        </div>
        <div>
          <label className="label">From name</label>
          <input className="field" value={form.fromName} onChange={(e) => setForm({ ...form, fromName: e.target.value })} />
        </div>
        <div>
          <label className="label">From address</label>
          <input className="field" type="email" value={form.fromEmail} onChange={(e) => setForm({ ...form, fromEmail: e.target.value })} />
        </div>
        <div style={{ gridColumn: "span 2" }}>
          <label className="label">Billing address</label>
          <input className="field" value={form.billingAddress} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16, gap: 10, alignItems: "center" }}>
        {saved && <span style={{ color: "var(--success)", fontSize: 12.5, fontWeight: 600 }}>Saved</span>}
        <button type="button" className="btn-primary" onClick={save}>Save changes</button>
      </div>
    </div>
  );
}
