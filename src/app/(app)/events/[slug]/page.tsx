import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Chip } from "@/components/ui";
import { eventStatusChip, ticketChip } from "@/lib/status";
import { eventStatusLabel, fmtDate, money, moneyCompact, num, pct, relative } from "@/lib/format";
import { TicketSaleToggle } from "@/components/tickets/TicketSaleToggle";
import { RegistrationsTable } from "@/components/registrations/RegistrationsTable";
import { EventTaskList } from "@/components/events/EventTaskList";
import { EventSettingsForm } from "@/components/events/EventSettingsForm";
import { PublishButton } from "@/components/events/PublishButton";
import { SendCampaignButton } from "@/components/marketing/SendCampaignButton";

const TABS = [
  ["overview", "Overview"],
  ["registrations", "Registrations"],
  ["attendance", "Attendance"],
  ["tickets", "Tickets"],
  ["marketing", "Marketing"],
  ["settings", "Settings"],
] as const;

export default async function EventOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await requireSession();
  const { slug } = await params;
  const tab = (await searchParams).tab || "overview";
  const event = await prisma.event.findFirst({
    where: { workspaceId: session.user.workspaceId, slug },
    include: {
      ticketTypes: { orderBy: { sortOrder: "asc" } },
      registrations: { include: { contact: true, ticketType: true }, orderBy: { createdAt: "desc" } },
      tasks: { orderBy: { sortOrder: "asc" } },
      campaigns: { orderBy: { createdAt: "desc" } },
      orders: { where: { status: "PAID" } },
      _count: { select: { registrations: true } },
    },
  });
  if (!event) notFound();

  const revenue = event.orders.reduce((s, o) => s + o.totalCents, 0);
  const checked = event.registrations.filter((r) => r.attendance === "CHECKED_IN" || r.attendance === "CHECKED_OUT").length;
  const noshow = event.registrations.filter((r) => r.attendance === "NO_SHOW").length;
  const confirmed = event.registrations.filter((r) => r.status === "CONFIRMED").length;
  const checkIns = await prisma.checkIn.findMany({
    where: { registration: { eventId: event.id } },
    include: { registration: { include: { contact: true, ticketType: true } } },
    orderBy: { createdAt: "desc" },
    take: 40,
  });
  const kpis = [
    { label: "Registrations", value: num(event._count.registrations), sub: `${event.capacity ? Math.round((event._count.registrations / event.capacity) * 100) : 0}% of capacity` },
    { label: "Revenue", value: moneyCompact(revenue), sub: `${event.orders.length} paid orders`, color: "var(--success)" },
    { label: "Checked in", value: num(checked), sub: "live now" },
    { label: "No shows", value: num(noshow), sub: `${pct(noshow, confirmed || 1)} of confirmed`, color: "var(--error)" },
    { label: "Attendance", value: pct(checked, event._count.registrations || 1), sub: "of registered" },
    { label: "Confirmed", value: num(confirmed), sub: "ready to attend" },
  ];

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: "-.3px" }}>{event.name}</h2>
            <Chip tone={eventStatusChip(event.status)}>{eventStatusLabel(event.status)}</Chip>
          </div>
          <div style={{ color: "var(--text-3)", fontSize: 12.5, marginTop: 4 }}>
            {fmtDate(event.startsAt)} · {event.venueName} · {event.city}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href={`/events/${event.slug}/page-builder`} className="btn-ghost">Page builder</Link>
          <Link href={`/e/${event.slug}`} className="btn-ghost" target="_blank">Public page</Link>
          <PublishButton eventId={event.id} status={event.status} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--border)", marginBottom: 16 }}>
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={`/events/${event.slug}?tab=${key}`}
            style={{
              padding: "10px 15px 13px",
              fontSize: 12.5,
              fontWeight: 600,
              color: tab === key ? "var(--text)" : "var(--text-3)",
              borderBottom: tab === key ? "2px solid var(--primary)" : "2px solid transparent",
            }}
          >
            {label}
          </Link>
        ))}
      </div>

      {tab !== "settings" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 12, marginBottom: 16 }}>
          {kpis.map((k) => (
            <div key={k.label} className="card" style={{ padding: "13px 15px" }}>
              <div style={{ fontSize: 11, color: "var(--text-2)" }}>{k.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-.5px", marginTop: 8, color: k.color }}>{k.value}</div>
              <div style={{ fontSize: 10.5, color: "var(--text-3)", marginTop: 3 }}>{k.sub}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", fontWeight: 600 }}>Recent registrations</div>
            {event.registrations.slice(0, 8).map((r) => (
              <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 18px", borderBottom: "1px solid var(--border)" }}>
                <span style={{ width: 30, height: 30, borderRadius: "50%", background: r.contact.avatarColor, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>{r.contact.initials}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{r.contact.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-3)" }}>{r.contact.email}</div>
                </div>
                <Chip tone={ticketChip(r.ticketType.name)}>{r.ticketType.name}</Chip>
                <span style={{ fontSize: 11, color: "var(--text-3)" }}>{relative(r.createdAt)}</span>
              </div>
            ))}
            {event.registrations.length === 0 && <div style={{ padding: 18, color: "var(--text-3)", fontSize: 12.5 }}>No registrations yet.</div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <EventTaskList tasks={event.tasks} />
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontWeight: 600, marginBottom: 12 }}>Campaigns</div>
              {event.campaigns.map((c) => (
                <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 12.5, gap: 8 }}>
                  <span style={{ fontWeight: 600 }}>{c.name}</span>
                  <span className="mono">{c.openCount ? `${Math.round((c.openCount / (c.sentCount || 1)) * 100)}%` : "—"}</span>
                </div>
              ))}
              {event.campaigns.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-3)" }}>No campaigns for this event.</div>}
            </div>
          </div>
        </div>
      )}

      {tab === "registrations" && (
        <RegistrationsTable
          rows={event.registrations.map((r) => ({
            id: r.id,
            code: r.code,
            name: r.contact.name,
            email: r.contact.email,
            initials: r.contact.initials,
            avBg: r.contact.avatarColor,
            ticket: r.ticketType.name,
            pay: r.paymentStatus,
            att: r.attendance,
            status: r.status,
            date: fmtDate(r.createdAt),
            event: event.name,
          }))}
        />
      )}

      {tab === "attendance" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontWeight: 600 }}>Check-in feed</div>
            <Link href="/check-in" className="btn-ghost" style={{ height: 30 }}>Open check-in</Link>
          </div>
          {checkIns.length === 0 && <div style={{ padding: 18, color: "var(--text-3)", fontSize: 12.5 }}>No check-ins yet.</div>}
          {checkIns.map((c) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 18px", borderBottom: "1px solid var(--border)" }}>
              <span style={{ width: 30, height: 30, borderRadius: "50%", background: c.registration.contact.avatarColor, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>{c.registration.contact.initials}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{c.registration.contact.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-3)" }} className="mono">{c.registration.code} · {c.method}</div>
              </div>
              <Chip tone={ticketChip(c.registration.ticketType.name)}>{c.registration.ticketType.name}</Chip>
              <span style={{ fontSize: 11, color: "var(--text-3)" }}>{relative(c.createdAt)}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "tickets" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", fontWeight: 600, borderBottom: "1px solid var(--border)" }}>Ticket types</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: "var(--surface-2)", textAlign: "left" }}>
                <th className="th">Ticket</th>
                <th className="th" style={{ textAlign: "right" }}>Price</th>
                <th className="th" style={{ textAlign: "right" }}>Sold</th>
                <th className="th" style={{ textAlign: "right" }}>Capacity</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {event.ticketTypes.map((t) => (
                <tr key={t.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "11px 14px", fontWeight: 600 }}>{t.name}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{money(t.priceCents)}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{num(t.soldCount)}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }} className="mono">{num(t.capacity)}</td>
                  <td style={{ padding: "11px 14px" }}><TicketSaleToggle id={t.id} onSale={t.onSale} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "marketing" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontWeight: 600 }}>Campaigns</div>
            <Link href="/marketing/campaigns/new" className="btn-primary">New campaign</Link>
          </div>
          {event.campaigns.length === 0 && <div style={{ padding: 18, color: "var(--text-3)", fontSize: 12.5 }}>No campaigns for this event yet.</div>}
          {event.campaigns.map((c) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 18px", borderBottom: "1px solid var(--border)", gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{c.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-3)" }}>{c.subject}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span className="mono" style={{ fontSize: 12 }}>{num(c.sentCount)} sent</span>
                <SendCampaignButton id={c.id} status={c.status} />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "settings" && (
        <EventSettingsForm
          event={{
            id: event.id,
            name: event.name,
            description: event.description,
            organizer: event.organizer,
            venueName: event.venueName,
            venueAddress: event.venueAddress,
            city: event.city,
            timezone: event.timezone,
            capacity: event.capacity,
            virtual: event.virtual,
          }}
        />
      )}
    </div>
  );
}
