import { prisma } from "@/lib/prisma";
import { afterRegistrationCreated } from "@/lib/lifecycle";
import { newQrToken, hashToken, newRegCode } from "@/lib/tokens";
import { initials, avatarColor } from "@/lib/format";
import { nanoid } from "nanoid";
import type { Prisma } from "@prisma/client";

export async function fulfillOrder(
  orderId: string,
  extra?: { answers?: Prisma.InputJsonValue; formId?: string },
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, event: true, registrations: true },
  });
  if (!order) return null;
  if (order.status === "PAID" && order.registrations.length > 0) {
    const existing = order.registrations[0]!;
    return { ...existing, qrToken: undefined as string | undefined };
  }

  let contact = order.contactId
    ? await prisma.contact.findUnique({ where: { id: order.contactId } })
    : await prisma.contact.findUnique({
        where: { workspaceId_email: { workspaceId: order.event.workspaceId, email: order.email.toLowerCase() } },
      });

  if (!contact) {
    contact = await prisma.contact.create({
      data: {
        workspaceId: order.event.workspaceId,
        name: order.name,
        email: order.email.toLowerCase(),
        initials: initials(order.name),
        avatarColor: avatarColor(Date.now()),
        consent: "SUBSCRIBED",
        segmentLabel: "CUSTOMER",
      },
    });
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: "PAID", contactId: contact.id },
  });

  const existingPayment = await prisma.payment.findFirst({ where: { orderId } });
  if (!existingPayment) {
    await prisma.payment.create({
      data: {
        orderId,
        amountCents: order.totalCents,
        status: "PAID",
        method: order.totalCents === 0 ? "free" : "card",
        processor: order.totalCents === 0 ? "comp" : "stripe",
        processorRef: order.stripePaymentId,
      },
    });
  }

  const count = await prisma.registration.count();
  let firstId: string | null = order.registrations[0]?.id ?? null;
  let firstToken: string | undefined;
  let n = count;
  for (const item of order.items) {
    const already = order.registrations.filter((r) => r.ticketTypeId === item.ticketTypeId).length;
    for (let i = already; i < item.quantity; i++) {
      n += 1;
      const qrToken = newQrToken();
      const reg = await prisma.registration.create({
        data: {
          code: `${newRegCode(n)}-${nanoid(4).toUpperCase()}`,
          eventId: order.eventId,
          contactId: contact.id,
          ticketTypeId: item.ticketTypeId,
          orderId: order.id,
          status: "CONFIRMED",
          paymentStatus: "PAID",
          qrTokenHash: hashToken(qrToken),
          answers: extra?.answers,
        },
      });
      await afterRegistrationCreated(reg.id);
      if (!firstToken) {
        firstToken = qrToken;
        if (!firstId) firstId = reg.id;
      }
    }
  }

  if (extra?.formId && firstId) {
    const form = await prisma.form.findUnique({ where: { id: extra.formId } });
    await prisma.formSubmission.create({
      data: {
        formId: extra.formId,
        payload: extra.answers ?? {},
        version: form?.publishedVersion ?? null,
      },
    });
  }

  if (!firstId) return null;
  const row = await prisma.registration.findUnique({ where: { id: firstId } });
  if (!row) return null;
  return { ...row, qrToken: firstToken };
}
