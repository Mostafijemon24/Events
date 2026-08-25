import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import Link from "next/link";
import { Chip } from "@/components/ui";
import { prettyEnum, stChip } from "@/lib/status";
import { num } from "@/lib/format";
import { Icons } from "@/components/icons";
import { SendCampaignButton } from "@/components/marketing/SendCampaignButton";
import { AutomationToggle } from "@/components/marketing/AutomationToggle";

export default async function MarketingPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await requireSession();
  const tab = (await searchParams).tab || "campaigns";
  const [campaigns, autos, templates, , emails] = await Promise.all([
    prisma.campaign.findMany({ where: { workspaceId: session.user.workspaceId }, orderBy: { createdAt: "desc" } }),
    prisma.automation.findMany({ where: { workspaceId: session.user.workspaceId }, include: { _count: { select: { steps: true } } } }),
    prisma.emailTemplate.findMany({ where: { workspaceId: session.user.workspaceId } }),
    prisma.segment.findMany({ where: { workspaceId: session.user.workspaceId } }),
    prisma.emailMessage.findMany({ where: { workspaceId: session.user.workspaceId }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const sent = campaigns.reduce((s, c) => s + c.sentCount, 0);
  const opened = campaigns.reduce((s, c) => s + c.openCount, 0);
  const tabs = ["campaigns", "automations", "templates", "inbox", "analytics"];
  return (
    <div className="page">
      <div style={{ display: "flex", gap: 2, marginBottom: 16, borderBottom: "1px solid var(--border)" }}>
        {tabs.map((t) => (
          <Link key={t} href={`/marketing?tab=${t}`} style={{ padding: "10px 14px", fontSize: 12.5, fontWeight: 600, color: tab === t ? "var(--text)" : "var(--text-3)", borderBottom: tab === t ? "2px solid var(--primary)" : "2px solid transparent", textTransform: "capitalize" }}>
            {t}
          </Link>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12, marginBottom: 18 }}>
        {[
          ["Sent", num(sent)],
          ["Opened", num(opened)],
          ["Open rate", sent ? `${Math.round((opened / sent) * 100)}%` : "—"],
          ["Campaigns", String(campaigns.length)],
          ["Automations", String(autos.filter((a) => a.status === "ACTIVE").length)],
        ].map(([label, value]) => (
          <div key={label} className="card" style={{ padding: "13px 15px" }}>
            <div style={{ fontSize: 11, color: "var(--text-2)" }}>{label}</div>
            <div style={{ fontSize: 21, fontWeight: 700, marginTop: 7 }}>{value}</div>
          </div>
        ))}
      </div>
      {tab === "campaigns" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontWeight: 600 }}>Campaigns</div>
            <Link href="/marketing/campaigns/new" className="btn-primary">{Icons.plus({ size: 15 })} New campaign</Link>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead><tr style={{ background: "var(--surface-2)", textAlign: "left" }}><th className="th">Campaign</th><th className="th">Status</th><th className="th" style={{ textAlign: "right" }}>Sent</th><th className="th" style={{ textAlign: "right" }}>Open</th><th className="th" style={{ textAlign: "right" }}>Click</th></tr></thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "11px 14px", fontWeight: 600 }}>{c.name}</td>
                  <td style={{ padding: "11px 14px" }}><Chip tone={stChip(c.status)}>{prettyEnum(c.status)}</Chip></td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{num(c.sentCount)}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{c.sentCount ? `${Math.round((c.openCount / c.sentCount) * 100)}%` : "—"}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }}>
                    <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10 }}>
                      <span className="mono">{c.sentCount ? `${Math.round((c.clickCount / c.sentCount) * 100)}%` : "—"}</span>
                      <SendCampaignButton id={c.id} status={c.status} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === "automations" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: 14 }}>
            <div style={{ fontWeight: 600 }}>Automations</div>
            <Link href="/marketing/automations/new" className="btn-primary">New automation</Link>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead><tr style={{ background: "var(--surface-2)", textAlign: "left" }}><th className="th">Automation</th><th className="th">Trigger</th><th className="th">Status</th><th className="th" style={{ textAlign: "right" }}>Enrolled</th></tr></thead>
            <tbody>
              {autos.map((a) => (
                <tr key={a.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "12px 14px" }}><span style={{ fontWeight: 600 }}>{a.name}</span></td>
                  <td style={{ padding: "12px 14px", color: "var(--text-2)" }}>{prettyEnum(a.trigger)}</td>
                  <td style={{ padding: "12px 14px" }}><AutomationToggle id={a.id} status={a.status} /></td>
                  <td style={{ padding: "12px 14px", textAlign: "right" }} className="mono">{num(a.enrolled)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === "templates" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
          {templates.map((t) => (
            <Link key={t.id} href={`/marketing/campaigns/new?template=${t.id}`} className="card" style={{ padding: 16, color: "var(--text)" }}>
              <div style={{ fontWeight: 600 }}>{t.name}</div>
              <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>{t.category}</div>
            </Link>
          ))}
        </div>
      )}
      {tab === "inbox" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: 14, fontWeight: 600, borderBottom: "1px solid var(--border)" }}>Sent / delivered / opened</div>
          {emails.map((e) => (
            <div key={e.id} style={{ display: "flex", justifyContent: "space-between", padding: "11px 14px", borderBottom: "1px solid var(--border)", fontSize: 12.5 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{e.subject}</div>
                <div style={{ color: "var(--text-3)", fontSize: 11 }}>{e.toName} · {e.toEmail}</div>
              </div>
              <Chip tone={stChip(e.status)}>{prettyEnum(e.status)}</Chip>
            </div>
          ))}
        </div>
      )}
      {tab === "analytics" && (
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontWeight: 600 }}>Email funnel (live)</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 180, marginTop: 16 }}>
            {[["Sent", sent, "var(--primary)"], ["Opened", opened, "#6f6be0"], ["Clicked", campaigns.reduce((s, c) => s + c.clickCount, 0), "var(--success)"]].map(([l, v, c]) => (
              <div key={String(l)} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                <span className="mono" style={{ fontSize: 11, fontWeight: 600 }}>{num(Number(v))}</span>
                <div style={{ width: "100%", background: String(c), borderRadius: "5px 5px 0 0", marginTop: 7, height: `${Math.max(8, (Number(v) / (sent || 1)) * 100)}%` }} />
                <span style={{ fontSize: 10.5, color: "var(--text-3)", marginTop: 8 }}>{String(l)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
