import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { Chip } from "@/components/ui";
import { prettyEnum, roleColor, stChip } from "@/lib/status";
import { Icons } from "@/components/icons";
import { InviteUser } from "@/components/settings/InviteUser";
import { PersistToggle } from "@/components/settings/PersistToggle";
import { ConnectButton } from "@/components/settings/ConnectButton";
import { OrgForm } from "@/components/settings/OrgForm";
import { money } from "@/lib/format";
import Link from "next/link";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await requireSession();
  const tab = (await searchParams).tab || "organization";
  const wsId = session.user.workspaceId;
  const [ws, members, roles, integrations, prefs, security, methods, invoices] = await Promise.all([
    prisma.workspace.findUniqueOrThrow({ where: { id: wsId } }),
    prisma.membership.findMany({ where: { workspaceId: wsId }, include: { user: true, role: true } }),
    prisma.role.findMany({ where: { workspaceId: wsId } }),
    prisma.integration.findMany({ where: { workspaceId: wsId } }),
    prisma.notificationPref.findMany({ where: { workspaceId: wsId } }),
    prisma.securitySetting.findMany({ where: { workspaceId: wsId } }),
    prisma.paymentMethodSetting.findMany({ where: { workspaceId: wsId } }),
    prisma.invoice.findMany({ where: { workspaceId: wsId }, orderBy: { date: "desc" } }),
  ]);
  const tabs = [
    ["organization", "Organization"],
    ["users", "Users"],
    ["roles", "Roles & Permissions"],
    ["integrations", "Integrations"],
    ["email", "Email"],
    ["payment", "Payment"],
    ["notifications", "Notifications"],
    ["security", "Security"],
    ["billing", "Billing"],
  ];
  return (
    <div style={{ display: "flex", height: "100%" }}>
      <div style={{ width: 214, flexShrink: 0, borderRight: "1px solid var(--border)", background: "var(--surface)", padding: "16px 12px" }}>
        {tabs.map(([key, label]) => (
          <Link key={key} href={`/settings?tab=${key}`} style={{ display: "flex", alignItems: "center", height: 36, padding: "0 12px", borderRadius: 8, fontSize: 12.5, fontWeight: tab === key ? 600 : 500, color: tab === key ? "var(--primary)" : "var(--text-2)", background: tab === key ? "var(--primary-soft)" : "transparent", marginBottom: 1 }}>
            {label}
          </Link>
        ))}
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 24 }}>
        <div style={{ maxWidth: 920 }}>
          {tab === "organization" && (
            <>
              <div className="set-hdr">Organization</div>
              <div className="set-sub">Your workspace identity, defaults and contact details.</div>
              <div className="card" style={{ padding: 22 }}>
                <OrgForm
                  initial={{
                    name: ws.name,
                    timezone: ws.timezone,
                    currency: ws.currency,
                    billingAddress: ws.billingAddress ?? "",
                    fromName: ws.fromName,
                    fromEmail: ws.fromEmail,
                  }}
                />
              </div>
            </>
          )}
          {tab === "users" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div><div className="set-hdr">Users</div><div className="set-sub">Manage team members and their access.</div></div>
                <InviteUser />
              </div>
              <div className="card" style={{ overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                  <thead><tr style={{ background: "var(--surface-2)", textAlign: "left" }}><th className="th">Member</th><th className="th">Role</th><th className="th">Status</th></tr></thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.id} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: "11px 14px" }}>
                          <div style={{ fontWeight: 600 }}>{m.user.name}</div>
                          <div style={{ fontSize: 11, color: "var(--text-3)" }}>{m.user.email}</div>
                        </td>
                        <td style={{ padding: "11px 14px" }}><span className="chip" style={{ background: "var(--surface-3)", color: roleColor[m.role.key] }}>{m.role.name}</span></td>
                        <td style={{ padding: "11px 14px" }}><Chip tone={stChip(m.status)}>{prettyEnum(m.status)}</Chip></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {tab === "roles" && (
            <>
              <div className="set-hdr">Roles & Permissions</div>
              <div className="set-sub">Control what each role can do across the workspace. Changes apply immediately.</div>
              <div className="card" style={{ overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                  <thead><tr style={{ background: "var(--surface-2)" }}><th className="th">Role</th><th className="th">View</th><th className="th">Create</th><th className="th">Edit</th><th className="th">Delete</th><th className="th">Export</th></tr></thead>
                  <tbody>
                    {roles.map((r) => (
                      <tr key={r.id} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: 12 }}>
                          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                            <span style={{ width: 8, height: 8, borderRadius: "50%", background: r.color }} />
                            <div><div style={{ fontWeight: 600 }}>{r.name}</div><div style={{ fontSize: 11, color: "var(--text-3)" }}>{r.description}</div></div>
                          </div>
                        </td>
                        {[r.canView, r.canCreate, r.canEdit, r.canDelete, r.canExport].map((v, i) => (
                          <td key={i} style={{ textAlign: "center" }}>{v ? <span style={{ color: "var(--success)" }}>{Icons.check({ size: 16 })}</span> : <span style={{ color: "var(--border-strong)" }}>—</span>}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {tab === "integrations" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {integrations.map((i) => (
                <div key={i.id} className="card" style={{ padding: 16, display: "flex", gap: 13, alignItems: "center" }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: i.bg, color: i.fg, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{i.mark}</div>
                  <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{i.name}</div><div style={{ fontSize: 11, color: "var(--text-3)" }}>{i.description}</div></div>
                  <ConnectButton id={i.id} connected={i.connected} />
                </div>
              ))}
            </div>
          )}
          {tab === "email" && (
            <>
              <div className="set-hdr">Email</div>
              <div className="set-sub">The name and address used on confirmation, reminder, and campaign emails.</div>
              <div className="card" style={{ padding: 22 }}>
                <OrgForm
                  initial={{
                    name: ws.name,
                    timezone: ws.timezone,
                    currency: ws.currency,
                    billingAddress: ws.billingAddress ?? "",
                    fromName: ws.fromName,
                    fromEmail: ws.fromEmail,
                  }}
                />
              </div>
            </>
          )}
          {tab === "payment" && (
            <>
              <div className="card" style={{ padding: 18, display: "flex", gap: 14, alignItems: "center", marginBottom: 16 }}>
                <div style={{ width: 44, height: 44, borderRadius: 11, background: "#635bff", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>S</div>
                <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>Stripe</div><div style={{ fontSize: 11.5, color: "var(--text-3)" }}>{ws.stripeAccountId ? `Connected · ${ws.stripeAccountId}` : "Not connected"}</div></div>
                <Chip tone={stChip("Active")}>{ws.stripeAccountId ? "Connected" : "Setup"}</Chip>
              </div>
              <div className="card" style={{ padding: 22 }}>
                {methods.map((m) => (
                  <div key={m.id} style={{ display: "flex", justifyContent: "space-between", padding: "11px 0", borderTop: "1px solid var(--border)" }}>
                    <span>{m.label}</span>
                    <PersistToggle on={m.enabled} payload={{ methodId: m.id, methodEnabled: !m.enabled }} />
                  </div>
                ))}
              </div>
            </>
          )}
          {tab === "notifications" && (
            <div className="card" style={{ overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 90px 90px 90px", padding: "11px 18px", background: "var(--surface-2)", fontSize: 11, fontWeight: 600, color: "var(--text-3)" }}>
                <span>Event</span><span style={{ textAlign: "center" }}>Email</span><span style={{ textAlign: "center" }}>Push</span><span style={{ textAlign: "center" }}>In-app</span>
              </div>
              {prefs.map((n) => (
                <div key={n.id} style={{ display: "grid", gridTemplateColumns: "1fr 90px 90px 90px", alignItems: "center", padding: "13px 18px", borderTop: "1px solid var(--border)" }}>
                  <div><div style={{ fontWeight: 600 }}>{n.label}</div><div style={{ fontSize: 11, color: "var(--text-3)" }}>{n.description}</div></div>
                  <div style={{ display: "flex", justifyContent: "center" }}><PersistToggle on={n.email} payload={{ prefId: n.id, prefField: "email", prefValue: !n.email }} /></div>
                  <div style={{ display: "flex", justifyContent: "center" }}><PersistToggle on={n.push} payload={{ prefId: n.id, prefField: "push", prefValue: !n.push }} /></div>
                  <div style={{ display: "flex", justifyContent: "center" }}><PersistToggle on={n.inApp} payload={{ prefId: n.id, prefField: "inApp", prefValue: !n.inApp }} /></div>
                </div>
              ))}
            </div>
          )}
          {tab === "security" && (
            <div className="card">
              {security.map((s) => (
                <div key={s.id} style={{ display: "flex", gap: 14, padding: "15px 18px", borderBottom: "1px solid var(--border)", alignItems: "center" }}>
                  <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{s.label}</div><div style={{ fontSize: 11.5, color: "var(--text-3)" }}>{s.description}</div></div>
                  {s.value ? <div className="set-input" style={{ width: 180 }}>{s.value}</div> : <PersistToggle on={!!s.enabled} payload={{ securityId: s.id, securityEnabled: !s.enabled }} />}
                </div>
              ))}
            </div>
          )}
          {tab === "billing" && (
            <>
              <div style={{ background: "linear-gradient(135deg,#6e6af0,#4b47c4)", borderRadius: "var(--r-lg)", padding: 22, color: "#fff", marginBottom: 16 }}>
                <div style={{ fontSize: 11, opacity: 0.85, textTransform: "uppercase" }}>Current plan</div>
                <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8 }}>{ws.plan}</div>
                <div style={{ fontSize: 12.5, opacity: 0.85 }}>$2,400 / month · billed annually</div>
              </div>
              <div className="card" style={{ overflow: "hidden" }}>
                <div style={{ padding: 13, fontWeight: 600, borderBottom: "1px solid var(--border)" }}>Invoices</div>
                {invoices.map((v) => (
                  <div key={v.id} style={{ display: "flex", justifyContent: "space-between", padding: "11px 14px", borderTop: "1px solid var(--border)", fontSize: 12.5 }}>
                    <span className="mono">{v.number}</span>
                    <span className="mono">{money(v.amountCents)}</span>
                    <Chip tone={stChip("Paid")}>Paid</Chip>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
