import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";
import { parseCheckInInput, verifySignedQr } from "@/lib/qr";
import { runAutomations } from "@/lib/automations";
import { recomputeSegments } from "@/lib/segments";
import { audit, notify } from "@/lib/audit";
import type { CheckInMethod, Prisma } from "@prisma/client";

export type CheckInResult =
  | { ok: true; state: "success" | "already"; registrationId: string; name: string; ticket: string; event: string; code: string }
  | { ok: false; state: "early" | "late" | "invalid" | "wrong" | "payment" | "cancelled" };

type RegWithJoin = Prisma.RegistrationGetPayload<{
  include: { contact: true; event: true; ticketType: true };
}>;

async function loadRegistration(opts: { token?: string; code?: string; raw?: string }): Promise<RegWithJoin | null> {
  const parsed = opts.raw ? parseCheckInInput(opts.raw) : { token: opts.token, code: opts.code };
  if (parsed.signed) {
    const reg = await prisma.registration.findUnique({
      where: { id: parsed.signed.registrationId },
      include: { contact: true, event: true, ticketType: true },
    });
    if (!reg) return null;
    if (!verifySignedQr(reg.id, reg.eventId, parsed.signed.mac)) return null;
    return reg;
  }
  if (parsed.token) {
    return prisma.registration.findUnique({
      where: { qrTokenHash: hashToken(parsed.token) },
      include: { contact: true, event: true, ticketType: true },
    });
  }
  if (parsed.code) {
    return prisma.registration.findUnique({
      where: { code: parsed.code },
      include: { contact: true, event: true, ticketType: true },
    });
  }
  return null;
}

export async function attemptCheckIn(opts: {
  token?: string;
  code?: string;
  raw?: string;
  eventId?: string;
  method: CheckInMethod;
  lat?: number;
  lng?: number;
  staffUserId?: string;
}): Promise<CheckInResult> {
  const reg = await loadRegistration(opts);
  if (!reg) return { ok: false, state: "invalid" };
  if (opts.eventId && opts.eventId !== reg.eventId) return { ok: false, state: "wrong" };
  if (reg.status === "CANCELLED") return { ok: false, state: "cancelled" };
  if (reg.paymentStatus !== "PAID" && reg.ticketType.priceCents > 0) return { ok: false, state: "payment" };

  const now = new Date();
  if (reg.event.checkInOpensAt && now < reg.event.checkInOpensAt) return { ok: false, state: "early" };
  if (reg.event.checkInClosesAt && now > reg.event.checkInClosesAt) return { ok: false, state: "late" };

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Registration" WHERE id = ${reg.id} FOR UPDATE`;
      const locked = await tx.registration.findUnique({ where: { id: reg.id } });
      if (!locked) return { kind: "invalid" as const };
      if (locked.attendance === "CHECKED_IN" || locked.attendance === "CHECKED_OUT") {
        return { kind: "already" as const };
      }
      await tx.checkIn.create({
        data: {
          registrationId: reg.id,
          method: opts.method,
          result: "success",
          latitude: opts.lat,
          longitude: opts.lng,
          staffUserId: opts.staffUserId,
        },
      });
      await tx.registration.update({
        where: { id: reg.id },
        data: { attendance: "CHECKED_IN" },
      });
      return { kind: "success" as const };
    });

    if (result.kind === "invalid") return { ok: false, state: "invalid" };
    if (result.kind === "already") {
      return {
        ok: true,
        state: "already",
        registrationId: reg.id,
        name: reg.contact.name,
        ticket: reg.ticketType.name,
        event: reg.event.name,
        code: reg.code,
      };
    }
  } catch {
    return { ok: false, state: "invalid" };
  }

  await prisma.contact.update({
    where: { id: reg.contactId },
    data: { leadScore: { increment: 5 } },
  });
  await runAutomations(reg.event.workspaceId, "CHECKED_IN", {
    registrationId: reg.id,
    contactId: reg.contactId,
  });
  await recomputeSegments(reg.event.workspaceId);
  await notify({
    workspaceId: reg.event.workspaceId,
    title: "Checked in",
    text: `— ${reg.contact.name} · ${reg.event.name}`,
    kind: "checkin",
    href: "/check-in",
  });
  await audit({
    workspaceId: reg.event.workspaceId,
    userId: opts.staffUserId,
    actorName: "Check-in",
    action: "Checked in",
    resource: "Registration",
    details: `${reg.code} · ${reg.contact.name}`,
  });

  return {
    ok: true,
    state: "success",
    registrationId: reg.id,
    name: reg.contact.name,
    ticket: reg.ticketType.name,
    event: reg.event.name,
    code: reg.code,
  };
}

export async function searchCheckInTargets(opts: {
  workspaceId: string;
  eventId: string;
  query: string;
}) {
  const q = opts.query.trim();
  if (q.length < 2) return [];
  const event = await prisma.event.findFirst({
    where: { id: opts.eventId, workspaceId: opts.workspaceId },
    select: { id: true },
  });
  if (!event) return [];
  const rows = await prisma.registration.findMany({
    where: {
      eventId: event.id,
      OR: [
        { code: { contains: q, mode: "insensitive" } },
        { contact: { name: { contains: q, mode: "insensitive" } } },
        { contact: { email: { contains: q, mode: "insensitive" } } },
      ],
    },
    include: { contact: true, ticketType: true },
    take: 12,
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    code: r.code,
    name: r.contact.name,
    email: r.contact.email,
    ticket: r.ticketType.name,
    attendance: r.attendance,
    status: r.status,
    paymentStatus: r.paymentStatus,
  }));
}
