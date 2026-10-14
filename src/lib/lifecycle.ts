import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";
import { audit, notify } from "@/lib/audit";
import { recomputeSegments } from "@/lib/segments";
import { runAutomations } from "@/lib/automations";
import { sendTemplatedEmail, emailLayout, workspaceAdminRecipient, appOrigin } from "@/lib/email";
import type { AttendanceStatus, PaymentStatus, RegistrationStatus } from "@prisma/client";

export async function afterRegistrationCreated(registrationId: string) {
  const reg = await prisma.registration.findUnique({
    where: { id: registrationId },
    include: { contact: true, event: true, ticketType: true, order: true },
  });
  if (!reg) return;

  await prisma.ticketType.update({
    where: { id: reg.ticketTypeId },
    data: { soldCount: { increment: 1 } },
  });

  const scoreBump = reg.ticketType.name === "VIP" ? 25 : reg.ticketType.name.includes("Pro") ? 15 : 8;
  await prisma.contact.update({
    where: { id: reg.contactId },
    data: {
      leadScore: { increment: scoreBump },
      segmentLabel: reg.ticketType.name === "VIP" ? "VIP" : "CUSTOMER",
    },
  });

  await notify({
    workspaceId: reg.event.workspaceId,
    title: "New registration",
    text: `— ${reg.contact.name} · ${reg.event.name}`,
    kind: "registration",
    href: "/registrations",
  });

  await audit({
    workspaceId: reg.event.workspaceId,
    actorName: "System",
    action: "Created",
    resource: "Registration",
    details: `${reg.code} · ${reg.contact.name}`,
    ip: "api · app",
    device: "webhook",
  });

  await sendTemplatedEmail({
    workspaceId: reg.event.workspaceId,
    toEmail: reg.contact.email,
    toName: reg.contact.name,
    subject: `You're registered for ${reg.event.name}`,
    html: emailLayout({
      heading: `You're registered for ${reg.event.name}`,
      bodyHtml: `<p>Hi ${reg.contact.name},</p><p>Your registration <strong>${reg.code}</strong> is confirmed for <strong>${reg.event.name}</strong> — ${reg.ticketType.name}.</p><p>Show your QR code at the door. Check-in is not automatic — staff or self check-in must still verify you.</p>`,
    }),
  });

  // Notify the workspace admin/organizer by email (in addition to the in-app bell).
  try {
    const admin = await workspaceAdminRecipient(reg.event.workspaceId);
    if (admin.email && admin.email.toLowerCase() !== reg.contact.email.toLowerCase()) {
      await sendTemplatedEmail({
        workspaceId: reg.event.workspaceId,
        toEmail: admin.email,
        toName: admin.name,
        subject: `New registration · ${reg.event.name}`,
        html: emailLayout({
          heading: `New registration for ${reg.event.name}`,
          bodyHtml: `<p><strong>${reg.contact.name}</strong> (${reg.contact.email}) just registered.</p><p>Ticket: <strong>${reg.ticketType.name}</strong><br/>Code: <strong>${reg.code}</strong></p>`,
          cta: { label: "View registrations", url: `${appOrigin()}/registrations` },
        }),
      });
    }
  } catch (err) {
    console.error("[lifecycle] admin registration email failed", err);
  }

  await recomputeSegments(reg.event.workspaceId);
  await runAutomations(reg.event.workspaceId, "REGISTRATION", { registrationId: reg.id, contactId: reg.contactId });
}

export async function updateRegistrationStatus(
  id: string,
  patch: { status?: RegistrationStatus; attendance?: AttendanceStatus; paymentStatus?: PaymentStatus },
  actorName: string,
) {
  const before = await prisma.registration.findUnique({
    where: { id },
    include: { contact: true, event: true },
  });
  if (!before) return;
  const updated = await prisma.registration.update({
    where: { id },
    data: patch,
    include: { contact: true, event: true },
  });
  await audit({
    workspaceId: updated.event.workspaceId,
    actorName,
    action: "Updated",
    resource: "Registration",
    details: `${updated.code} · ${updated.contact.name}`,
  });
  if (patch.attendance === "CHECKED_IN") {
    await runAutomations(updated.event.workspaceId, "CHECKED_IN", {
      registrationId: updated.id,
      contactId: updated.contactId,
    });
  }
  if (patch.attendance === "NO_SHOW") {
    await runAutomations(updated.event.workspaceId, "NO_SHOW", {
      registrationId: updated.id,
      contactId: updated.contactId,
    });
  }
  await recomputeSegments(updated.event.workspaceId);
  return updated;
}

export function verifyQrHash(raw: string, storedHash: string) {
  return hashToken(raw) === storedHash;
}
