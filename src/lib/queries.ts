import { prisma } from "@/lib/prisma";
import { startOfDay, subDays } from "date-fns";

export function rangeToDays(range: string) {
  const now = new Date();
  if (range === "Today") return 1;
  if (range === "Last 7 days") return 7;
  if (range === "Last 90 days") return 90;
  if (range === "Year to date") {
    const start = new Date(now.getFullYear(), 0, 1);
    return Math.max(1, Math.round((now.getTime() - start.getTime()) / 86400000) + 1);
  }
  if (range === "All time") return 3650;
  return 30;
}

function deltaLabel(curr: number, prev: number) {
  if (prev === 0) return { label: curr === 0 ? "—" : "+100%", up: curr > 0 };
  const p = ((curr - prev) / prev) * 100;
  const sign = p > 0 ? "+" : "";
  return { label: `${sign}${p.toFixed(1)}%`, up: p >= 0 };
}

export async function dashboardData(workspaceId: string, rangeDays = 30) {
  const now = new Date();
  const since = startOfDay(subDays(now, rangeDays - 1));
  const prevSince = startOfDay(subDays(since, rangeDays));
  const trendDays = Math.min(rangeDays, 90);
  const [
    events,
    registrations,
    payments,
    campaigns,
    recentRegs,
    recentAudit,
  ] = await Promise.all([
    prisma.event.findMany({ where: { workspaceId }, include: { _count: { select: { registrations: true } }, orders: { where: { status: "PAID" } } } }),
    prisma.registration.findMany({
      where: { event: { workspaceId } },
      include: { contact: true, event: true, ticketType: true },
    }),
    prisma.payment.findMany({
      where: { order: { event: { workspaceId } }, status: "PAID" },
    }),
    prisma.campaign.findMany({ where: { workspaceId } }),
    prisma.registration.findMany({
      where: { event: { workspaceId } },
      include: { contact: true, event: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.auditLog.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const inRange = <T extends { createdAt: Date }>(rows: T[], from: Date, to = now) =>
    rows.filter((r) => r.createdAt >= from && r.createdAt <= to);

  const rangeRegs = inRange(registrations, since);
  const prevRegs = inRange(registrations, prevSince, since);
  const rangePay = inRange(payments, since);
  const prevPay = inRange(payments, prevSince, since);
  const rangeRev = rangePay.reduce((s, p) => s + p.amountCents, 0);
  const prevRev = prevPay.reduce((s, p) => s + p.amountCents, 0);
  const upcoming = events.filter((e) => e.startsAt > now && e.status !== "DRAFT" && e.status !== "ENDED").length;
  const checked = rangeRegs.filter((r) => r.attendance === "CHECKED_IN" || r.attendance === "CHECKED_OUT").length;
  const prevChecked = prevRegs.filter((r) => r.attendance === "CHECKED_IN" || r.attendance === "CHECKED_OUT").length;
  const confirmed = rangeRegs.filter((r) => r.status === "CONFIRMED").length;
  const attRate = rangeRegs.length ? checked / rangeRegs.length : 0;
  const activeCampaigns = campaigns.filter((c) => c.status === "SENDING" || c.status === "SCHEDULED" || c.status === "SENT").length;
  const rangeEvents = events.filter((e) => e.createdAt >= since).length;
  const prevEvents = events.filter((e) => e.createdAt >= prevSince && e.createdAt < since).length;

  const trend: { day: string; regs: number; rev: number }[] = [];
  for (let i = 0; i < trendDays; i++) {
    const d = startOfDay(subDays(now, trendDays - 1 - i));
    const next = i === trendDays - 1 ? now : startOfDay(subDays(now, trendDays - 2 - i));
    const dayRegs = registrations.filter((r) => r.createdAt >= d && r.createdAt < (i === trendDays - 1 ? new Date(now.getTime() + 1) : next)).length;
    const dayRev = payments.filter((p) => p.createdAt >= d && p.createdAt < (i === trendDays - 1 ? new Date(now.getTime() + 1) : next)).reduce((s, p) => s + p.amountCents, 0);
    trend.push({ day: d.toISOString(), regs: dayRegs, rev: dayRev });
  }

  const upcomingEvents = events
    .filter((e) => e.status !== "ENDED")
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
    .slice(0, 5)
    .map((e) => {
      const paid = e.orders.reduce((s, o) => s + o.totalCents, 0);
      const capPct = e.capacity ? Math.round((e._count.registrations / e.capacity) * 100) : 0;
      return { ...e, paid, capPct };
    });

  const byEvent = events.map((e) => {
    const regs = registrations.filter((r) => r.eventId === e.id);
    const paid = e.orders.reduce((s, o) => s + o.totalCents, 0);
    const inCount = regs.filter((r) => r.attendance === "CHECKED_IN" || r.attendance === "CHECKED_OUT").length;
    return {
      id: e.id,
      slug: e.slug,
      name: e.name,
      regs: regs.length,
      confirmed: regs.filter((r) => r.status === "CONFIRMED").length,
      checkedIn: inCount,
      revenue: paid,
      attendance: regs.length ? inCount / regs.length : 0,
    };
  });

  return {
    kpis: {
      events: events.length,
      upcoming,
      registrations: rangeRegs.length,
      revenue: rangeRev,
      attendance: attRate,
      campaigns: campaigns.filter((c) => c.status === "SENT" || c.status === "SENDING" || c.status === "SCHEDULED").length || activeCampaigns,
    },
    deltas: {
      events: deltaLabel(rangeEvents, prevEvents),
      upcoming: { label: `${upcoming}`, up: true },
      registrations: deltaLabel(rangeRegs.length, prevRegs.length),
      revenue: deltaLabel(rangeRev, prevRev),
      attendance: deltaLabel(checked, prevChecked),
      campaigns: { label: String(activeCampaigns), up: activeCampaigns > 0 },
    },
    funnel: {
      registered: rangeRegs.length,
      confirmed,
      checkedIn: checked,
      full: rangeRegs.filter((r) => r.attendance === "CHECKED_IN").length,
    },
    trend,
    upcomingEvents,
    recentRegs,
    recentAudit,
    byEvent,
    campaigns,
    rangeRegs,
  };
}
