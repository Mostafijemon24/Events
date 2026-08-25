"use client";

import { useCallback, useEffect, useState } from "react";
import { Chip } from "@/components/ui";
import { prettyEnum, stChip, ticketChip } from "@/lib/status";
import { QrCameraScanner } from "@/components/checkin/QrCameraScanner";

type LookupHit = {
  code: string;
  name: string;
  email: string;
  ticket: string;
  attendance: string;
  status: string;
  paymentStatus: string;
};

export function CheckInStudio({
  eventName,
  eventId,
  venue,
  opensLabel,
  closesLabel,
  radiusM,
  kpis,
  feed,
}: {
  eventName: string;
  eventId: string;
  venue: string;
  opensLabel: string;
  closesLabel: string;
  radiusM: number;
  kpis: { label: string; value: string; sub: string; color?: string }[];
  feed: { name: string; initials: string; accent: string; ticket: string; time: string; method: string; code: string }[];
}) {
  const [state, setState] = useState("idle");
  const [msg, setMsg] = useState<string | null>(null);
  const [staffCode, setStaffCode] = useState("");
  const [search, setSearch] = useState("");
  const [hits, setHits] = useState<LookupHit[]>([]);
  const [liveKpis, setLiveKpis] = useState(kpis);
  const [liveFeed, setLiveFeed] = useState(feed);
  const [camera, setCamera] = useState<"off" | "staff" | "kiosk">("off");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const tick = async () => {
      const res = await fetch(`/api/check-in/live?eventId=${eventId}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.kpis) setLiveKpis(data.kpis);
      if (data.feed) setLiveFeed(data.feed);
    };
    tick();
    const id = setInterval(tick, 4000);
    return () => clearInterval(id);
  }, [eventId]);

  const run = useCallback(
    async (raw: string, method: "SELF" | "STAFF" | "KIOSK" = "STAFF") => {
      const value = raw.trim();
      if (!value) {
        setState("invalid");
        setMsg("Enter a QR payload, registration ID, name, or email.");
        return;
      }
      setBusy(true);
      setState("verifying");
      const res = await fetch("/api/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw: value, eventId, method }),
      });
      const data = await res.json();
      setBusy(false);
      if (res.status === 401 || res.status === 403) {
        setState("invalid");
        setMsg(data.error || "You do not have permission to check people in.");
        return;
      }
      setState(data.state ?? "invalid");
      setMsg(data.name ? `${data.name} · ${data.code}` : data.error || null);
      setCamera("off");
    },
    [eventId],
  );

  async function lookup() {
    const q = search.trim();
    if (q.length < 2) return;
    const res = await fetch(`/api/check-in/lookup?eventId=${encodeURIComponent(eventId)}&q=${encodeURIComponent(q)}`);
    if (!res.ok) return;
    const data = await res.json();
    setHits(data.results ?? []);
  }

  return (
    <div className="page-wide">
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, marginBottom: 16 }}>
        <div style={{ background: "linear-gradient(135deg,#1b2a20,#12321f)", border: "1px solid #1f5b38", borderRadius: "var(--r-lg)", padding: "18px 20px", color: "#eafaf0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 600, color: "#8bd3a8" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#3ddc84" }} />
            CHECK-IN IS LIVE · {eventName}
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: 12 }}>
            <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: "-1px", lineHeight: 1 }}>{liveKpis[1]?.value}</div>
            <div style={{ fontSize: 13, color: "#a9d9bd", paddingBottom: 6 }}>checked in of {liveKpis[0]?.value} registered</div>
          </div>
          <div style={{ marginTop: 14, display: "flex", gap: 8 }}>
            <button type="button" onClick={() => setCamera("staff")} style={{ height: 34, padding: "0 14px", borderRadius: 8, border: "none", background: "#eafaf0", color: "#12321f", fontWeight: 600, cursor: "pointer" }}>Open scanner</button>
            <button type="button" onClick={() => setCamera("kiosk")} style={{ height: 34, padding: "0 14px", borderRadius: 8, border: "1px solid rgba(234,250,240,.35)", background: "transparent", color: "#eafaf0", fontWeight: 600, cursor: "pointer" }}>Launch kiosk</button>
          </div>
        </div>
        <div className="card" style={{ padding: "16px 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ fontWeight: 600 }}>Check-in policy</div>
            <Chip tone={stChip("Active")}>Active</Chip>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "9px 16px" }}>
            {[
              ["Check-in opens", opensLabel],
              ["Check-in closes", closesLabel],
              ["Venue", venue || "Not set"],
              ["Radius", `${radiusM} meters`],
            ].map(([l, v]) => (
              <div key={l}><div style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", fontWeight: 600 }}>{l}</div><div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>{v}</div></div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 12, marginBottom: 8 }} className="kpi-row">
        {liveKpis.map((k) => (
          <div key={k.label} className="card" style={{ padding: "13px 15px" }}>
            <div style={{ fontSize: 11, color: "var(--text-2)" }}>{k.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 8, color: k.color }}>{k.value}</div>
            <div style={{ fontSize: 10.5, color: "var(--text-3)", marginTop: 3 }}>{k.sub}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 11.5, color: "var(--text-3)", margin: "10px 2px 18px" }}>A signed QR identifies the attendee. Attendance is created only after verification. Registered, paid, ticket issued, checked in, and present are separate states.</div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(340px,380px) 1fr", gap: 18 }}>
        <div>
          <div style={{ fontWeight: 600, marginBottom: 10 }}>Staff / kiosk scanner</div>
          <div style={{ background: "#0f1319", borderRadius: 34, padding: 12, width: 320, margin: "0 auto" }}>
            <div style={{ background: "var(--surface-2)", borderRadius: 24, minHeight: 520, overflow: "hidden", display: "flex", flexDirection: "column", padding: 16 }}>
              <div style={{ height: 30, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ width: 90, height: 5, borderRadius: 3, background: "var(--border-strong)" }} /></div>
              {camera !== "off" && (
                <QrCameraScanner
                  onDetect={(value) => run(value, camera === "kiosk" ? "KIOSK" : "STAFF")}
                  onClose={() => setCamera("off")}
                />
              )}
              {state === "verifying" && (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ width: 56, height: 56, borderRadius: "50%", border: "4px solid var(--primary-soft)", borderTopColor: "var(--primary)", animation: "spin .8s linear infinite" }} />
                  <div style={{ fontWeight: 700, marginTop: 20 }}>Verifying check-in…</div>
                </div>
              )}
              {state !== "verifying" && state !== "idle" && (
                <div style={{ padding: "18px 8px", textAlign: "center" }}>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>{state === "success" ? "Check-in confirmed" : prettyEnum(state)}</div>
                  <div style={{ fontSize: 12.5, color: "var(--text-3)", marginTop: 8 }}>{msg}</div>
                  <button type="button" className="btn-ghost" style={{ marginTop: 18 }} onClick={() => { setState("idle"); setMsg(null); }}>Scan next</button>
                </div>
              )}
              {camera === "off" && state !== "verifying" && (
                <div style={{ marginTop: 8 }}>
                  <label className="label">Manual QR or registration ID</label>
                  <input className="field" value={staffCode} onChange={(e) => setStaffCode(e.target.value)} placeholder="Paste QR payload or REG-…" />
                  <button type="button" className="btn-primary-full" style={{ marginTop: 10 }} disabled={busy} onClick={() => run(staffCode, "STAFF")}>Check in</button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="card" style={{ padding: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>Find attendee</div>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="field" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email, or registration ID" onKeyDown={(e) => { if (e.key === "Enter") void lookup(); }} />
              <button type="button" className="btn-ghost" onClick={() => void lookup()}>Search</button>
            </div>
            {hits.length === 0 && search.length >= 2 && (
              <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 12 }}>No matching registrations for this event.</div>
            )}
            {hits.map((h) => (
              <div key={h.code} style={{ display: "flex", gap: 10, padding: "10px 0", borderBottom: "1px solid var(--border)", alignItems: "center" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 12.5 }}>{h.name}</div>
                  <div style={{ fontSize: 10.5, color: "var(--text-3)" }}>{h.email} · {h.ticket} · {h.code}</div>
                </div>
                <Chip tone={ticketChip(h.attendance)}>{prettyEnum(h.attendance)}</Chip>
                <button type="button" className="btn-ghost" disabled={busy} onClick={() => run(h.code, "STAFF")}>Check in</button>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ fontWeight: 600 }}>Live check-in feed</div>
              <span style={{ color: "var(--success)", fontSize: 11, fontWeight: 600 }}>Live</span>
            </div>
            {liveFeed.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-3)" }}>No check-ins yet.</div>}
            {liveFeed.map((f) => (
              <div key={f.code + f.time} style={{ display: "flex", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                <span style={{ width: 30, height: 30, borderRadius: "50%", background: f.accent, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>{f.initials}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 12.5 }}>{f.name}</div>
                  <div style={{ fontSize: 10.5, color: "var(--text-3)" }}>{f.ticket} · {f.time}</div>
                </div>
                <Chip tone={ticketChip(f.method)}>{prettyEnum(f.method)}</Chip>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
