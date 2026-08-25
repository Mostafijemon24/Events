"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const FIELDS = ["ticket", "consent", "score", "tag", "status"];
const OPS = ["is", "is not", "gte", "lte"];

export default function SegmentBuilderPage() {
  const [name, setName] = useState("VIP Attendees");
  const [rules, setRules] = useState([{ field: "ticket", op: "is", value: "VIP" }]);
  const router = useRouter();
  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <div className="card" style={{ padding: 22 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Segment builder</div>
        <div style={{ fontSize: 12.5, color: "var(--text-3)", marginBottom: 18 }}>Rules recompute automatically as registrations and scores change.</div>
        <label className="label">Name</label>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
        <div style={{ marginTop: 18, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Rules (AND)</div>
        {rules.map((r, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 8 }}>
            <select className="field" value={r.field} onChange={(e) => setRules((s) => s.map((x, j) => (j === i ? { ...x, field: e.target.value } : x)))}>
              {FIELDS.map((f) => <option key={f}>{f}</option>)}
            </select>
            <select className="field" value={r.op} onChange={(e) => setRules((s) => s.map((x, j) => (j === i ? { ...x, op: e.target.value } : x)))}>
              {OPS.map((f) => <option key={f}>{f}</option>)}
            </select>
            <input className="field" value={r.value} onChange={(e) => setRules((s) => s.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
          </div>
        ))}
        <button type="button" className="btn-ghost" onClick={() => setRules((s) => [...s, { field: "score", op: "gte", value: "50" }])}>+ Add rule</button>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22 }}>
          <button type="button" className="btn-ghost" onClick={() => router.push("/audience")}>Cancel</button>
          <button
            type="button"
            className="btn-primary"
            onClick={async () => {
              await fetch("/api/segments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, rules, criteria: rules.map((r) => `${r.field} ${r.op} ${r.value}`).join(" AND ") }) });
              router.push("/audience");
            }}
          >
            Save segment
          </button>
        </div>
      </div>
    </div>
  );
}
