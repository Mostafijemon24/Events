"use server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { updateRegistrationStatus } from "@/lib/lifecycle";
import { attemptCheckIn } from "@/lib/checkin";
import { sendTemplatedEmail } from "@/lib/email";
import { revalidatePath } from "next/cache";

export async function checkInRegistration(id: string) {
  await requireSession();
  const r = await prisma.registration.findUnique({ where: { id } });
  if (!r) return;
  await attemptCheckIn({ code: r.code, eventId: r.eventId, method: "STAFF" });
  revalidateRegs();
}

export async function cancelRegistration(id: string) {
  const session = await requireSession();
  await updateRegistrationStatus(id, { status: "CANCELLED", attendance: "NO_SHOW" }, session.user.name ?? "User");
  revalidateRegs();
}

export async function cycleRegistrationStatus(id: string) {
  const session = await requireSession();
  const r = await prisma.registration.findUnique({ where: { id } });
  if (!r) return;
  const cycle = ["CONFIRMED", "WAITLIST", "PENDING", "CANCELLED"] as const;
  const nx = cycle[(cycle.indexOf(r.status as (typeof cycle)[number]) + 1) % cycle.length]!;
  await updateRegistrationStatus(id, { status: nx }, session.user.name ?? "User");
  revalidateRegs();
}

export async function resendConfirmation(id: string) {
  const session = await requireSession();
  const r = await prisma.registration.findUnique({
    where: { id },
    include: { event: true, ticketType: true, contact: true },
  });
  if (!r || r.event.workspaceId !== session.user.workspaceId) return { ok: false };
  await sendTemplatedEmail({
    workspaceId: session.user.workspaceId,
    toEmail: r.contact.email,
    toName: r.contact.name,
    subject: `Your tickets — ${r.event.name}`,
    html: `<p>Hi ${r.contact.name},</p><p>Your registration <strong>${r.code}</strong> for ${r.event.name} is confirmed (${r.ticketType.name}). Present this code at check-in.</p>`,
  });
  revalidateRegs();
  return { ok: true };
}

function revalidateRegs() {
  revalidatePath("/registrations");
  revalidatePath("/check-in");
  revalidatePath("/analytics");
  revalidatePath("/events", "layout");
  revalidatePath("/");
}
