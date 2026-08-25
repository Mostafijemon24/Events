import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { CheckInStudio } from "@/components/checkin/CheckInStudio";
import { num, pct } from "@/lib/format";

function when(d: Date | null | undefined, fallback: string) {
  if (!d) return fallback;
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default async function CheckInPage() {
  const session = await requireSession();
  const event = await prisma.event.findFirst({
    where: { workspaceId: session.user.workspaceId, status: { in: ["LIVE", "REGISTRATION_OPEN", "STARTS_SOON"] } },
    include: {
      _count: { select: { registrations: true } },
      registrations: { include: { contact: true, ticketType: true, checkIns: { orderBy: { createdAt: "desc" }, take: 1 } } },
    },
    orderBy: { startsAt: "asc" },
  });
  const liveEvent = event ?? (await prisma.event.findFirst({
    where: { workspaceId: session.user.workspaceId },
    include: {
      _count: { select: { registrations: true } },
      registrations: { include: { contact: true, ticketType: true, checkIns: { orderBy: { createdAt: "desc" }, take: 1 } } },
    },
  }));
  if (!liveEvent) return <div className="page">No events yet. Create an event before opening check-in.</div>;

  const checked = liveEvent.registrations.filter((r) => r.attendance === "CHECKED_IN" || r.attendance === "CHECKED_OUT").length;
  const out = liveEvent.registrations.filter((r) => r.attendance === "CHECKED_OUT").length;
  const noshow = liveEvent.registrations.filter((r) => r.attendance === "NO_SHOW").length;
  const feed = liveEvent.registrations
    .filter((r) => r.checkIns[0])
    .sort((a, b) => (b.checkIns[0]!.createdAt.getTime() - a.checkIns[0]!.createdAt.getTime()))
    .slice(0, 8)
    .map((r) => ({
      name: r.contact.name,
      initials: r.contact.initials,
      accent: r.contact.avatarColor,
      ticket: r.ticketType.name,
      time: r.checkIns[0]!.createdAt.toLocaleTimeString(),
      method: r.checkIns[0]!.method,
      code: r.code,
    }));

  return (
    <CheckInStudio
      eventName={liveEvent.name}
      eventId={liveEvent.id}
      venue={liveEvent.venueName ?? ""}
      opensLabel={when(liveEvent.checkInOpensAt, "When the event window starts")}
      closesLabel={when(liveEvent.checkInClosesAt, "When the event window ends")}
      radiusM={liveEvent.checkInRadiusM}
      kpis={[
        { label: "Registered", value: num(liveEvent._count.registrations), sub: "total" },
        { label: "Checked in", value: num(checked), sub: "live", color: "var(--success)" },
        { label: "Not checked in", value: num(liveEvent._count.registrations - checked - noshow), sub: "on site pending" },
        { label: "Checked out", value: num(out), sub: "left venue" },
        { label: "No show", value: noshow ? num(noshow) : "—", sub: "after cutoff" },
        { label: "Attendance rate", value: pct(checked, liveEvent._count.registrations || 1), sub: "of registered", color: "var(--success)" },
      ]}
      feed={feed}
    />
  );
}
