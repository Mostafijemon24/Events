"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Chip } from "@/components/ui";
import { attChip, payChip, prettyEnum, stChip, ticketChip } from "@/lib/status";
import { Icons } from "@/components/icons";
import { cancelRegistration, checkInRegistration, cycleRegistrationStatus, resendConfirmation } from "@/app/(app)/registrations/actions";

type Row = {
  id: string;
  code: string;
  name: string;
  email: string;
  initials: string;
  avBg: string;
  ticket: string;
  pay: string;
  att: string;
  status: string;
  date: string;
  event: string;
};

const FILTERS = ["All", "Confirmed", "Pending", "Waitlist", "Checked in", "Cancelled"] as const;

export function RegistrationsTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [menu, setMenu] = useState<string | null>(null);
  const [detail, setDetail] = useState<Row | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const qq = q.toLowerCase();
      const qOk = !qq || `${r.name} ${r.email} ${r.code} ${r.event}`.toLowerCase().includes(qq);
      const fOk =
        filter === "All" ||
        (filter === "Checked in" ? r.att === "CHECKED_IN" || r.att === "CHECKED_OUT" : r.status.toUpperCase() === filter.toUpperCase() || prettyEnum(r.status) === filter);
      return qOk && fOk;
    });
  }, [rows, q, filter]);

  function ping(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }

  async function run(fn: () => Promise<unknown>, msg: string) {
    await fn();
    ping(msg);
    setMenu(null);
    router.refresh();
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, height: 36, padding: "0 12px", borderRadius: 9, border: "1px solid var(--border)", background: "var(--surface)", minWidth: 240, flex: 1, maxWidth: 340 }}>
          {Icons.search({ size: 15, style: { color: "var(--text-3)" } })}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search registrations…" style={{ flex: 1, border: "none", outline: "none", background: "none", fontFamily: "inherit", fontSize: 13 }} />
        </div>
        <div style={{ display: "flex", gap: 2, background: "var(--surface-3)", padding: 3, borderRadius: 9, flexWrap: "wrap" }}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className="btn-ghost"
              style={{ height: 28, background: filter === f ? "var(--surface)" : "transparent", boxShadow: filter === f ? "var(--sh-sm)" : "none" }}
            >
              {f}
            </button>
          ))}
        </div>
        <button type="button" className="btn-ghost" onClick={() => {
          const head = ["Reg ID", "Name", "Email", "Ticket", "Payment", "Attendance", "Status"];
          const csv = [head.join(","), ...filtered.map((r) => [r.code, r.name, r.email, r.ticket, r.pay, r.att, r.status].join(","))].join("\n");
          const blob = new Blob([csv], { type: "text/csv" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "registrations.csv";
          a.click();
          ping("Exported CSV");
        }}>{Icons.download({ size: 14 })} Export CSV</button>
      </div>
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)", fontSize: 12, color: "var(--text-3)" }}>
          <b style={{ color: "var(--text-2)" }}>{filtered.length}</b> registrations
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: 1040 }}>
            <thead>
              <tr style={{ background: "var(--surface-2)", color: "var(--text-3)", textAlign: "left" }}>
                <th className="th" />
                <th className="th">Reg ID</th>
                <th className="th">Attendee</th>
                <th className="th">Event</th>
                <th className="th">Ticket</th>
                <th className="th">Payment</th>
                <th className="th">Attendance</th>
                <th className="th">Status</th>
                <th className="th">Registered</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const on = !!sel[r.id];
                return (
                  <tr key={r.id} style={{ borderTop: "1px solid var(--border)", background: on ? "var(--primary-soft)" : "transparent" }}>
                    <td style={{ padding: "11px 14px" }}>
                      <button type="button" onClick={() => setSel((s) => ({ ...s, [r.id]: !s[r.id] }))} style={{ width: 17, height: 17, borderRadius: 5, border: on ? "none" : "1.5px solid var(--border-strong)", background: on ? "var(--primary)" : "var(--surface)", color: "#fff" }}>
                        {on ? Icons.check({ size: 12 }) : null}
                      </button>
                    </td>
                    <td style={{ padding: "11px 14px" }} className="mono">{r.code}</td>
                    <td style={{ padding: "11px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ width: 28, height: 28, borderRadius: "50%", background: r.avBg, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>{r.initials}</span>
                        <div>
                          <div style={{ fontWeight: 600 }}>{r.name}</div>
                          <div style={{ fontSize: 11, color: "var(--text-3)" }}>{r.email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{r.event}</td>
                    <td style={{ padding: "11px 14px" }}><Chip tone={ticketChip(r.ticket)}>{r.ticket}</Chip></td>
                    <td style={{ padding: "11px 14px" }}><Chip tone={payChip(r.pay)}>{prettyEnum(r.pay)}</Chip></td>
                    <td style={{ padding: "11px 14px" }}><Chip tone={attChip(r.att)}>{prettyEnum(r.att)}</Chip></td>
                    <td style={{ padding: "11px 14px" }}><Chip tone={stChip(r.status)}>{prettyEnum(r.status)}</Chip></td>
                    <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{r.date}</td>
                    <td style={{ padding: "11px 14px", textAlign: "right", position: "relative" }}>
                      <button type="button" onClick={() => setMenu(menu === r.id ? null : r.id)} style={{ width: 28, height: 28, border: "none", background: "none", cursor: "pointer", color: "var(--text-3)" }}>{Icons.more({ size: 16 })}</button>
                      {menu === r.id && (
                        <div className="card" style={{ position: "absolute", right: 10, top: 36, width: 192, padding: 6, zIndex: 20, boxShadow: "var(--sh-lg)" }}>
                          <Btn onClick={() => { setDetail(r); setMenu(null); }}>View details</Btn>
                          <Btn onClick={() => run(() => checkInRegistration(r.id), `${r.name} checked in`)}>Check in</Btn>
                          <Btn onClick={() => run(() => cycleRegistrationStatus(r.id), "Status updated")}>Change status</Btn>
                          <Btn onClick={() => run(() => resendConfirmation(r.id), `Confirmation email sent to ${r.email}`)}>Resend confirmation</Btn>
                          <Btn danger onClick={() => run(() => cancelRegistration(r.id), `${r.code} cancelled`)}>Cancel registration</Btn>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {detail && (
        <div onClick={() => setDetail(null)} style={{ position: "fixed", inset: 0, background: "rgba(15,19,25,.35)", zIndex: 80, display: "flex", justifyContent: "flex-end" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: 420, height: "100%", background: "var(--surface)", borderLeft: "1px solid var(--border)", padding: 22, overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{detail.name}</div>
              <button type="button" className="btn-ghost" onClick={() => setDetail(null)}>Close</button>
            </div>
            <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }} className="mono">{detail.code}</div>
            <div style={{ marginTop: 16, display: "grid", gap: 10, fontSize: 12.5 }}>
              <Row k="Email" v={detail.email} />
              <Row k="Event" v={detail.event} />
              <Row k="Ticket" v={detail.ticket} />
              <Row k="Payment" v={prettyEnum(detail.pay)} />
              <Row k="Attendance" v={prettyEnum(detail.att)} />
              <Row k="Status" v={prettyEnum(detail.status)} />
            </div>
            <button type="button" className="btn-primary" style={{ marginTop: 20, width: "100%", justifyContent: "center" }} onClick={() => run(() => checkInRegistration(detail.id), `${detail.name} checked in`)}>
              Check in
            </button>
          </div>
        </div>
      )}
      {toast && <div style={{ position: "fixed", bottom: 24, right: 24, background: "var(--nav-bg)", color: "#fff", padding: "12px 16px", borderRadius: 10, fontWeight: 600, zIndex: 200 }}>{toast}</div>}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
      <span style={{ color: "var(--text-3)" }}>{k}</span>
      <span style={{ fontWeight: 600 }}>{v}</span>
    </div>
  );
}
function Btn({ children, onClick, danger }: { children: import("react").ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 11px", borderRadius: 7, border: "none", background: "transparent", color: danger ? "var(--error)" : "var(--text)", fontSize: 12.5, fontWeight: danger ? 600 : 500, fontFamily: "inherit", cursor: "pointer" }}>
      {children}
    </button>
  );
}
