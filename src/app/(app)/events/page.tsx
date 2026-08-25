import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { EventsBoard } from "@/components/events/EventsBoard";
import { moneyCompact, num, eventStatusLabel, categoryLabel, fmtDate } from "@/lib/format";

export default async function EventsPage() {
  const session = await requireSession();
  const events = await prisma.event.findMany({
    where: { workspaceId: session.user.workspaceId },
    include: {
      _count: { select: { registrations: true } },
      orders: { where: { status: "PAID" }, select: { totalCents: true } },
      registrations: { where: { attendance: { in: ["CHECKED_IN", "CHECKED_OUT"] } }, select: { id: true } },
    },
    orderBy: { startsAt: "desc" },
  });

  const rows = events.map((e) => {
    const revenue = e.orders.reduce((s, o) => s + o.totalCents, 0);
    const att = e._count.registrations
      ? `${Math.round((e.registrations.length / e._count.registrations) * 100)}%`
      : "—";
    return {
      id: e.id,
      slug: e.slug,
      name: e.name,
      location: e.city ?? e.venueName ?? "",
      date: fmtDate(e.startsAt),
      startsAt: e.startsAt.toISOString(),
      status: eventStatusLabel(e.status),
      statusKey: e.status,
      category: categoryLabel(e.category),
      reg: num(e._count.registrations),
      regN: e._count.registrations,
      cap: num(e.capacity),
      capPct: `${e.capacity ? Math.min(100, Math.round((e._count.registrations / e.capacity) * 100)) : 0}%`,
      revenue: moneyCompact(revenue),
      revN: revenue,
      att,
      accent: e.accent,
      banner: e.banner,
    };
  });

  const counts = {
    all: rows.length,
    live: rows.filter((e) => !["Draft", "Ended"].includes(e.status)).length,
    draft: rows.filter((e) => e.status === "Draft").length,
    past: rows.filter((e) => e.status === "Ended").length,
  };

  return <EventsBoard events={rows} counts={counts} />;
}
