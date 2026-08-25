import { requireSession } from "@/lib/rbac";
import { dashboardData, rangeToDays } from "@/lib/queries";
import { fmtDate, moneyCompact, num, pct, relative } from "@/lib/format";
import { eventStatusLabel } from "@/lib/format";
import { eventStatusChip } from "@/lib/status";
import { Chip } from "@/components/ui";
import { Icons } from "@/components/icons";
import Link from "next/link";
import { DashboardControls } from "@/components/dashboard/DashboardControls";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const session = await requireSession();
  const sp = await searchParams;
  const range = sp.range || "Last 30 days";
  const days = rangeToDays(range);
  const data = await dashboardData(session.user.workspaceId, days);
  const first = session.user.name?.split(" ")[0] ?? "Amara";
  const maxReg = Math.max(1, ...data.trend.map((t) => t.regs));
  const maxRev = Math.max(1, ...data.trend.map((t) => t.rev));

  const kpis = [
    { label: "Total Events", value: String(data.kpis.events), delta: data.deltas.events.label, up: data.deltas.events.up, href: "/events", bg: "var(--primary-soft)", fg: "var(--primary)", icon: Icons.events({ size: 15 }) },
    { label: "Upcoming", value: String(data.kpis.upcoming), delta: data.deltas.upcoming.label, up: data.deltas.upcoming.up, href: "/events", bg: "var(--info-soft)", fg: "var(--info)", icon: Icons.clock({ size: 15 }) },
    { label: "Registrations", value: num(data.kpis.registrations), delta: data.deltas.registrations.label, up: data.deltas.registrations.up, href: "/registrations", bg: "#eef7f0", fg: "var(--success)", icon: Icons.attendees({ size: 15 }) },
    { label: "Revenue", value: moneyCompact(data.kpis.revenue), delta: data.deltas.revenue.label, up: data.deltas.revenue.up, href: "/payments", bg: "#eef7f0", fg: "var(--success)", icon: Icons.dollar({ size: 15 }) },
    { label: "Attendance", value: pct(data.funnel.checkedIn, data.funnel.registered || 1), delta: data.deltas.attendance.label, up: data.deltas.attendance.up, href: "/analytics?tab=attendance", bg: "var(--primary-soft)", fg: "var(--primary)", icon: Icons.check({ size: 15 }) },
    { label: "Active Campaigns", value: String(data.kpis.campaigns), delta: data.deltas.campaigns.label, up: data.deltas.campaigns.up, href: "/marketing", bg: "#f6ecf9", fg: "#a24bc4", icon: Icons.marketing({ size: 15 }) },
  ];

  const funnel = [
    { label: "Registered", value: num(data.funnel.registered), pct: "100%", color: "var(--primary)" },
    { label: "Confirmed", value: num(data.funnel.confirmed), pct: `${Math.round((data.funnel.confirmed / (data.funnel.registered || 1)) * 100)}%`, color: "#6f6be0" },
    { label: "Checked in", value: num(data.funnel.checkedIn), pct: `${Math.round((data.funnel.checkedIn / (data.funnel.registered || 1)) * 100)}%`, color: "var(--success)" },
    { label: "Full session", value: num(data.funnel.full), pct: `${Math.round((data.funnel.full / (data.funnel.registered || 1)) * 100)}%`, color: "#8bd3a8" },
  ];

  return (
    <div className="page">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 18, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-.3px" }}>Good morning, {first} 👋</div>
          <div style={{ color: "var(--text-2)", marginTop: 2 }}>
            Here&apos;s what&apos;s happening across your events today, {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}.
          </div>
        </div>
        <DashboardControls range={range} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 12, marginBottom: 16 }}>
        {kpis.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className="card"
            style={{ padding: "14px 15px", cursor: "pointer", transition: "box-shadow .15s,transform .15s,border-color .15s" }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, color: "var(--text-2)", fontWeight: 500 }}>{k.label}</span>
              <span style={{ width: 26, height: 26, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", background: k.bg, color: k.fg }}>
                {k.icon}
              </span>
            </div>
            <div style={{ fontSize: 23, fontWeight: 700, letterSpacing: "-.6px", marginTop: 10 }}>{k.value}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 5 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: k.up ? "var(--success)" : "var(--text-2)" }}>{k.delta}</span>
              <span style={{ fontSize: 10.5, color: "var(--text-3)" }}>vs prev</span>
            </div>
          </Link>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 16 }}>
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 18px 6px" }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Registrations & Revenue</div>
              <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 1 }}>Daily trend · {range.toLowerCase()}</div>
            </div>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--text-2)" }}>
                <span style={{ width: 9, height: 9, borderRadius: 3, background: "var(--primary)" }} />
                Registrations
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--text-2)" }}>
                <span style={{ width: 9, height: 9, borderRadius: 3, background: "#8bd3a8" }} />
                Revenue
              </span>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 170, padding: "14px 18px 16px" }}>
            {data.trend.map((b) => (
              <div key={b.day} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 2, height: "100%" }} title={b.day.slice(0, 10)}>
                <div style={{ width: "100%", background: "#a7e0c0", borderRadius: "3px 3px 0 0", height: `${Math.max(4, (b.rev / maxRev) * 52)}%` }} />
                <div style={{ width: "100%", background: "var(--primary)", borderRadius: "3px 3px 0 0", height: `${Math.max(6, (b.regs / maxReg) * 100)}%` }} />
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: "15px 18px" }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>Attendance funnel</div>
          <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 16 }}>Registered → attended</div>
          {funnel.map((f) => (
            <div key={f.label} style={{ marginBottom: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                <span style={{ color: "var(--text-2)" }}>{f.label}</span>
                <span style={{ fontWeight: 600 }}>{f.value}</span>
              </div>
              <div style={{ height: 8, borderRadius: 5, background: "var(--surface-3)", overflow: "hidden" }}>
                <div style={{ height: "100%", borderRadius: 5, background: f.color, width: f.pct }} />
              </div>
            </div>
          ))}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px dashed var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, color: "var(--text-2)" }}>Overall attendance</span>
            <span style={{ fontSize: 20, fontWeight: 700, color: "var(--success)", letterSpacing: "-.5px" }}>
              {pct(data.funnel.checkedIn, data.funnel.registered || 1)}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Upcoming events</div>
            <Link href="/events" style={{ fontSize: 12, fontWeight: 600 }}>View all</Link>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ color: "var(--text-3)", textAlign: "left", background: "var(--surface-2)" }}>
                <th className="th">Event</th>
                <th className="th">Date</th>
                <th className="th" style={{ textAlign: "right" }}>Registered</th>
                <th className="th" style={{ textAlign: "right" }}>Revenue</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.upcomingEvents.map((e) => (
                <tr key={e.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "11px 14px" }}>
                    <Link href={`/events/${e.slug}`} style={{ color: "var(--text)", fontWeight: 600 }}>
                      {e.name}
                    </Link>
                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>{e.venueName} · {e.city}</div>
                  </td>
                  <td style={{ padding: "11px 14px", color: "var(--text-2)" }}>{fmtDate(e.startsAt)}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">
                    {num(e._count.registrations)} / {num(e.capacity)}
                  </td>
                  <td style={{ padding: "11px 14px", textAlign: "right", color: "var(--success)", fontWeight: 600 }} className="mono">
                    {moneyCompact(e.paid)}
                  </td>
                  <td style={{ padding: "11px 14px" }}>
                    <Chip tone={eventStatusChip(e.status)}>{eventStatusLabel(e.status)}</Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card" style={{ padding: "14px 18px" }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Activity</div>
          {data.recentAudit.map((a) => (
            <div key={a.id} style={{ display: "flex", gap: 10, padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: "var(--surface-3)", flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 12.5 }}>
                  <b>{a.actorName}</b> {a.action.toLowerCase()} {a.details}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-3)" }}>{relative(a.createdAt)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
