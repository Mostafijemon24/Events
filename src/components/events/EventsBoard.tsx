"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icons } from "@/components/icons";
import { Chip, EmptyState } from "@/components/ui";
import { eventStatusChip } from "@/lib/status";

type Row = {
  id: string;
  slug: string;
  name: string;
  location: string;
  date: string;
  startsAt: string;
  status: string;
  statusKey: string;
  category: string;
  reg: string;
  regN: number;
  cap: string;
  capPct: string;
  revenue: string;
  revN: number;
  att: string;
  accent: string;
  banner: string;
};

type FilterProps = {
  id: string;
  label: string;
  options: string[];
  value: string;
  open: string | null;
  onOpen: (id: string | null) => void;
  onChange: (v: string) => void;
};

function Filter({ id, label, options, value, open, onOpen, onChange }: FilterProps) {
  return (
    <div style={{ position: "relative" }}>
      <button type="button" className="btn-ghost" onClick={() => onOpen(open === id ? null : id)} style={{ borderColor: open === id ? "var(--primary)" : undefined, color: open === id || (value.startsWith("All") ? false : true) ? (open === id ? "var(--primary)" : "var(--text-2)") : undefined }}>
        {label}
        {Icons.chevronDown({ size: 13, style: { marginLeft: 2 } })}
      </button>
      {open === id && (
        <div className="card" onClick={(e) => e.stopPropagation()} style={{ position: "absolute", top: 40, left: 0, minWidth: 180, padding: 5, zIndex: 60, boxShadow: "var(--sh-lg)" }}>
          {options.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => {
                onChange(o);
                onOpen(null);
              }}
              style={{
                display: "flex",
                width: "100%",
                padding: "8px 10px",
                borderRadius: 7,
                border: "none",
                background: o === value ? "var(--primary-soft)" : "transparent",
                color: o === value ? "var(--primary)" : "var(--text)",
                fontSize: 12.5,
                fontWeight: o === value ? 600 : 500,
                fontFamily: "inherit",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function EventsBoard({
  events,
  counts,
}: {
  events: Row[];
  counts: { all: number; live: number; draft: number; past: number };
}) {
  const [tab, setTab] = useState("All events");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [statusF, setStatusF] = useState("All statuses");
  const [catF, setCatF] = useState("All categories");
  const [dateF, setDateF] = useState("All dates");
  const [sortF, setSortF] = useState("Date (newest)");
  const [open, setOpen] = useState<string | null>(null);

  const tabs = [
    ["All events", counts.all],
    ["Live", counts.live],
    ["Draft", counts.draft],
    ["Past", counts.past],
  ] as const;

  const filtered = useMemo(() => {
    const group = (s: string) => (s === "Draft" ? "Draft" : s === "Ended" ? "Past" : "Live");
    const list = events.filter((e) => {
      const tabOk = tab === "All events" || group(e.status) === tab;
      const qq = q.toLowerCase();
      const qOk = !qq || e.name.toLowerCase().includes(qq) || e.location.toLowerCase().includes(qq) || e.category.toLowerCase().includes(qq);
      const stOk =
        statusF === "All statuses" ||
        (statusF === "Live" ? group(e.status) === "Live" : e.status === statusF);
      const catOk = catF === "All categories" || e.category === catF;
      const dateOk = dateF === "All dates" || (dateF === "Upcoming" ? e.status !== "Ended" : e.status === "Ended");
      return tabOk && qOk && stOk && catOk && dateOk;
    });
    const sorted = [...list];
    if (sortF === "Name (A–Z)") sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortF === "Registrations") sorted.sort((a, b) => b.regN - a.regN);
    else if (sortF === "Revenue") sorted.sort((a, b) => b.revN - a.revN);
    else sorted.sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
    return sorted;
  }, [events, tab, q, statusF, catF, dateF, sortF]);

  const tabStyle = (active: boolean) => ({
    display: "inline-flex" as const,
    alignItems: "center",
    gap: 7,
    height: 30,
    padding: "0 13px",
    borderRadius: 7,
    border: "none",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: 12.5,
    fontWeight: 600,
    background: active ? "var(--surface)" : "transparent",
    color: active ? "var(--text)" : "var(--text-2)",
    boxShadow: active ? "var(--sh-sm)" : "none",
  });

  return (
    <div className="page">
      {open && <div onClick={() => setOpen(null)} style={{ position: "fixed", inset: 0, zIndex: 55 }} />}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 2, background: "var(--surface-3)", padding: 3, borderRadius: 9 }}>
          {tabs.map(([label, count]) => (
            <button key={label} type="button" onClick={() => setTab(label)} style={tabStyle(label === tab)}>
              {label}
              <span style={{ fontSize: 11, fontWeight: 600, padding: "0 6px", borderRadius: 20, background: label === tab ? "var(--primary-soft)" : "var(--surface-3)", color: label === tab ? "var(--primary)" : "var(--text-3)" }}>
                {count}
              </span>
            </button>
          ))}
        </div>
        <Link href="/events/new" className="btn-primary">
          {Icons.plus({ size: 15 })}
          Create Event
        </Link>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap", position: "relative", zIndex: 56 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 220, height: 36, padding: "0 12px", borderRadius: 9, border: "1px solid var(--border)", background: "var(--surface)" }}>
          {Icons.search({ size: 15, style: { color: "var(--text-3)" } })}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events…" style={{ flex: 1, border: "none", outline: "none", background: "none", fontFamily: "inherit", fontSize: 13 }} />
        </div>
        <Filter id="status" label={statusF === "All statuses" ? "Status" : statusF} value={statusF} onChange={setStatusF} options={["All statuses", "Live", "Registration open", "Published", "Starts soon", "Draft", "Ended"]} open={open} onOpen={setOpen} />
        <Filter id="date" label={dateF === "All dates" ? "Date" : dateF} value={dateF} onChange={setDateF} options={["All dates", "Upcoming", "Past"]} open={open} onOpen={setOpen} />
        <Filter id="cat" label={catF === "All categories" ? "Category" : catF} value={catF} onChange={setCatF} options={["All categories", "Conference", "Workshop", "Summit", "Meetup", "Retreat", "Graduation Ceremony", "Wedding Program"]} open={open} onOpen={setOpen} />
        <Filter id="sort" label={`Sort: ${sortF.replace(/ \(.*/, "")}`} value={sortF} onChange={setSortF} options={["Date (newest)", "Name (A–Z)", "Registrations", "Revenue"]} open={open} onOpen={setOpen} />
        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 8, padding: 2 }}>
          <button type="button" onClick={() => setView("grid")} style={{ width: 32, height: 28, border: "none", borderRadius: 6, background: view === "grid" ? "var(--surface)" : "transparent", color: view === "grid" ? "var(--text)" : "var(--text-3)", cursor: "pointer" }}>
            {Icons.grid({ size: 15 })}
          </button>
          <button type="button" onClick={() => setView("list")} style={{ width: 32, height: 28, border: "none", borderRadius: 6, background: view === "list" ? "var(--surface)" : "transparent", color: view === "list" ? "var(--text)" : "var(--text-3)", cursor: "pointer" }}>
            {Icons.list({ size: 15 })}
          </button>
        </div>
      </div>

      {filtered.length === 0 && (
        <EmptyState
          title="No events match your filters"
          body="Try a different status, category, or search term — or clear all filters to see every event."
          action={
            <button type="button" className="btn-primary" onClick={() => { setTab("All events"); setQ(""); setStatusF("All statuses"); setCatF("All categories"); setDateF("All dates"); }}>
              Clear all filters
            </button>
          }
        />
      )}

      {view === "grid" && filtered.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
          {filtered.map((e) => (
            <Link key={e.id} href={`/events/${e.slug}`} className="card" style={{ overflow: "hidden", cursor: "pointer" }}>
              <div style={{ height: 96, position: "relative", background: e.banner }}>
                <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(135deg,rgba(255,255,255,.08) 0 10px,transparent 10px 20px)" }} />
                <span style={{ position: "absolute", top: 11, left: 12 }}>
                  <Chip tone={eventStatusChip(e.status)}>{e.status}</Chip>
                </span>
                <span style={{ position: "absolute", top: 11, right: 12, fontSize: 11, fontWeight: 600, color: "#fff", background: "rgba(15,19,25,.32)", padding: "3px 9px", borderRadius: 20 }}>
                  {e.category}
                </span>
              </div>
              <div style={{ padding: "14px 15px 15px" }}>
                <div style={{ fontSize: 14.5, fontWeight: 600, letterSpacing: "-.2px" }}>{e.name}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-3)", fontSize: 11.5, marginTop: 4 }}>
                  {Icons.pin({ size: 13 })}
                  {e.location}
                  <span style={{ width: 3, height: 3, borderRadius: "50%", background: "var(--border-strong)" }} />
                  {e.date}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14, paddingTop: 13, borderTop: "1px solid var(--border)" }}>
                  <div>
                    <div style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 500, textTransform: "uppercase", letterSpacing: ".03em" }}>Registered</div>
                    <div style={{ fontWeight: 700, fontSize: 15, marginTop: 2 }}>
                      {e.reg} <span style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 400 }}>/ {e.cap}</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 500, textTransform: "uppercase", letterSpacing: ".03em" }}>Revenue</div>
                    <div style={{ fontWeight: 700, fontSize: 15, marginTop: 2, color: "var(--success)" }}>{e.revenue}</div>
                  </div>
                </div>
                <div style={{ height: 6, borderRadius: 4, background: "var(--surface-3)", marginTop: 12, overflow: "hidden" }}>
                  <div style={{ height: "100%", borderRadius: 4, background: e.accent, width: e.capPct }} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {view === "list" && filtered.length > 0 && (
        <div className="card" style={{ overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ color: "var(--text-3)", textAlign: "left", background: "var(--surface-2)" }}>
                <th className="th">Event</th>
                <th className="th">Date</th>
                <th className="th">Location</th>
                <th className="th" style={{ textAlign: "right" }}>Registered</th>
                <th className="th" style={{ textAlign: "right" }}>Revenue</th>
                <th className="th" style={{ textAlign: "right" }}>Attendance</th>
                <th className="th">Status</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "11px 14px" }}>
                    <Link href={`/events/${e.slug}`} style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text)", fontWeight: 600 }}>
                      <span style={{ width: 8, height: 32, borderRadius: 3, background: e.accent }} />
                      {e.name}
                    </Link>
                  </td>
                  <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{e.date}</td>
                  <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{e.location}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right", fontWeight: 600 }} className="mono">{e.reg}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right", fontWeight: 600, color: "var(--success)" }} className="mono">{e.revenue}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{e.att}</td>
                  <td style={{ padding: "11px 14px" }}><Chip tone={eventStatusChip(e.status)}>{e.status}</Chip></td>
                  <td style={{ padding: "11px 14px", textAlign: "right", color: "var(--text-3)" }}>{Icons.more({ size: 16 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
