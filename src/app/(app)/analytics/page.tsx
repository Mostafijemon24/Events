import { requireSession } from "@/lib/rbac";
import { dashboardData, rangeToDays } from "@/lib/queries";
import { fmtDate, money, num, pct } from "@/lib/format";
import Link from "next/link";
import { ExportPanel } from "@/components/analytics/ExportPanel";

const TABS = ["overview", "registrations", "attendance", "revenue", "marketing", "journey", "export"] as const;

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await requireSession();
  const tab = (await searchParams).tab || "overview";
  const data = await dashboardData(session.user.workspaceId, rangeToDays("Last 90 days"));
  const csv = [
    ["Event", "Registrations", "Confirmed", "Checked in", "Attendance", "Revenue"].join(","),
    ...data.byEvent.map((e) => [e.name, e.regs, e.confirmed, e.checkedIn, `${Math.round(e.attendance * 100)}%`, (e.revenue / 100).toFixed(2)].join(",")),
  ].join("\n");

  return (
    <div className="page">
      <div style={{ display: "flex", gap: 2, background: "var(--surface-3)", padding: 3, borderRadius: 9, marginBottom: 16, flexWrap: "wrap" }}>
        {TABS.map((t) => (
          <Link key={t} href={`/analytics?tab=${t}`} className="btn-ghost" style={{ height: 30, background: tab === t ? "var(--surface)" : "transparent", boxShadow: tab === t ? "var(--sh-sm)" : "none", textTransform: "capitalize" }}>
            {t}
          </Link>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 16 }}>
        {[
          ["Registrations", num(data.kpis.registrations)],
          ["Checked in", num(data.funnel.checkedIn)],
          ["Attendance", pct(data.funnel.checkedIn, data.funnel.registered || 1)],
          ["Revenue", money(data.kpis.revenue)],
        ].map(([l, v]) => (
          <div key={l} className="card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: "var(--text-2)" }}>{l}</div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 8 }}>{v}</div>
          </div>
        ))}
      </div>

      {(tab === "overview" || tab === "journey") && (
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontWeight: 600 }}>{tab === "journey" ? "Event journey funnel" : "Overview funnel"}</div>
          <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 16 }}>Visit → register → pay → check-in → attend</div>
          {[
            ["Registered", data.funnel.registered, "100%"],
            ["Confirmed", data.funnel.confirmed, pct(data.funnel.confirmed, data.funnel.registered || 1, 0)],
            ["Checked in", data.funnel.checkedIn, pct(data.funnel.checkedIn, data.funnel.registered || 1, 0)],
            ["Full session", data.funnel.full, pct(data.funnel.full, data.funnel.registered || 1, 0)],
          ].map(([l, v, p]) => (
            <div key={String(l)} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}><span>{l}</span><span className="mono">{num(Number(v))} · {p}</span></div>
              <div style={{ height: 8, background: "var(--surface-3)", borderRadius: 5, overflow: "hidden", marginTop: 5 }}>
                <div style={{ height: "100%", width: String(p), background: "var(--primary)", borderRadius: 5 }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "registrations" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", fontWeight: 600, borderBottom: "1px solid var(--border)" }}>Registrations by event</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: "var(--surface-2)", textAlign: "left" }}>
                <th className="th">Event</th>
                <th className="th" style={{ textAlign: "right" }}>Registered</th>
                <th className="th" style={{ textAlign: "right" }}>Confirmed</th>
              </tr>
            </thead>
            <tbody>
              {data.byEvent.map((e) => (
                <tr key={e.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "11px 14px" }}><Link href={`/events/${e.slug}`} style={{ fontWeight: 600, color: "var(--text)" }}>{e.name}</Link></td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{num(e.regs)}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{num(e.confirmed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "attendance" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", fontWeight: 600, borderBottom: "1px solid var(--border)" }}>Attendance by event</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: "var(--surface-2)", textAlign: "left" }}>
                <th className="th">Event</th>
                <th className="th" style={{ textAlign: "right" }}>Checked in</th>
                <th className="th" style={{ textAlign: "right" }}>Rate</th>
              </tr>
            </thead>
            <tbody>
              {data.byEvent.map((e) => (
                <tr key={e.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "11px 14px" }}><Link href={`/events/${e.slug}?tab=attendance`} style={{ fontWeight: 600, color: "var(--text)" }}>{e.name}</Link></td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{num(e.checkedIn)}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{pct(e.checkedIn, e.regs || 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "revenue" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", fontWeight: 600, borderBottom: "1px solid var(--border)" }}>Revenue by event</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: "var(--surface-2)", textAlign: "left" }}>
                <th className="th">Event</th>
                <th className="th" style={{ textAlign: "right" }}>Orders</th>
                <th className="th" style={{ textAlign: "right" }}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {data.byEvent.map((e) => (
                <tr key={e.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "11px 14px" }}><Link href={`/events/${e.slug}`} style={{ fontWeight: 600, color: "var(--text)" }}>{e.name}</Link></td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{num(e.regs)}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right", color: "var(--success)", fontWeight: 600 }} className="mono">{money(e.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "marketing" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", fontWeight: 600, borderBottom: "1px solid var(--border)" }}>Campaign performance</div>
          {data.campaigns.map((c) => (
            <div key={c.id} style={{ display: "flex", justifyContent: "space-between", padding: "12px 18px", borderBottom: "1px solid var(--border)", fontSize: 12.5 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{c.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-3)" }}>{c.status}</div>
              </div>
              <div className="mono">{num(c.sentCount)} sent · {c.sentCount ? `${Math.round((c.openCount / c.sentCount) * 100)}%` : "—"} open</div>
            </div>
          ))}
        </div>
      )}

      {tab === "export" && <ExportPanel csv={csv} filename={`analytics-${fmtDate(new Date()).replace(/\s/g, "-")}.csv`} />}
    </div>
  );
}
