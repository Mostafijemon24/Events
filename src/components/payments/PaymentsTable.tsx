"use client";

import { useMemo, useState } from "react";
import { Chip } from "@/components/ui";
import { payChip, prettyEnum } from "@/lib/status";

type Row = {
  id: string;
  ref: string;
  event: string;
  payer: string;
  method: string;
  amount: string;
  status: string;
  date: string;
};

const FILTERS = ["All", "Paid", "Pending", "Failed", "Refunded"] as const;

export function PaymentsTable({ rows }: { rows: Row[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const filtered = useMemo(
    () => rows.filter((r) => filter === "All" || prettyEnum(r.status) === filter || r.status.toUpperCase() === filter.toUpperCase()),
    [rows, filter],
  );
  return (
    <>
      <div style={{ display: "flex", gap: 2, background: "var(--surface-3)", padding: 3, borderRadius: 9, marginBottom: 14, flexWrap: "wrap" }}>
        {FILTERS.map((f) => (
          <button key={f} type="button" className="btn-ghost" onClick={() => setFilter(f)} style={{ height: 30, background: filter === f ? "var(--surface)" : "transparent", boxShadow: filter === f ? "var(--sh-sm)" : "none" }}>
            {f}
          </button>
        ))}
      </div>
      <div className="card" style={{ overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: "var(--surface-2)", textAlign: "left" }}>
              <th className="th">Reference</th>
              <th className="th">Event</th>
              <th className="th">Payer</th>
              <th className="th">Method</th>
              <th className="th" style={{ textAlign: "right" }}>Amount</th>
              <th className="th">Status</th>
              <th className="th">Date</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} style={{ borderTop: "1px solid var(--border)" }}>
                <td style={{ padding: "11px 14px" }} className="mono">{p.ref}</td>
                <td style={{ padding: "11px 14px" }}>{p.event}</td>
                <td style={{ padding: "11px 14px" }}>{p.payer}</td>
                <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{p.method}</td>
                <td style={{ padding: "11px 14px", textAlign: "right", fontWeight: 600 }} className="mono">{p.amount}</td>
                <td style={{ padding: "11px 14px" }}><Chip tone={payChip(p.status)}>{prettyEnum(p.status)}</Chip></td>
                <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{p.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
