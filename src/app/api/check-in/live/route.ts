import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { num, pct } from "@/lib/format";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const eventId = new URL(req.url).searchParams.get("eventId");
  const event = eventId
    ? await prisma.event.findFirst({
        where: { id: eventId, workspaceId: session.user.workspaceId },
        include: {
          _count: { select: { registrations: true } },
          registrations: { include: { contact: true, ticketType: true, checkIns: { orderBy: { createdAt: "desc" }, take: 1 } } },
        },
      })
    : null;
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const checked = event.registrations.filter((r) => r.attendance === "CHECKED_IN" || r.attendance === "CHECKED_OUT").length;
  const out = event.registrations.filter((r) => r.attendance === "CHECKED_OUT").length;
  const noshow = event.registrations.filter((r) => r.attendance === "NO_SHOW").length;
  const feed = event.registrations
    .filter((r) => r.checkIns[0])
    .sort((a, b) => b.checkIns[0]!.createdAt.getTime() - a.checkIns[0]!.createdAt.getTime())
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

  return NextResponse.json({
    kpis: [
      { label: "Registered", value: num(event._count.registrations), sub: "total" },
      { label: "Checked in", value: num(checked), sub: "live", color: "var(--success)" },
      { label: "Not checked in", value: num(event._count.registrations - checked - noshow), sub: "on site pending" },
      { label: "Checked out", value: num(out), sub: "left venue" },
      { label: "No show", value: noshow ? num(noshow) : "—", sub: "after cutoff" },
      { label: "Attendance rate", value: pct(checked, event._count.registrations || 1), sub: "of registered", color: "var(--success)" },
    ],
    feed,
  });
}
