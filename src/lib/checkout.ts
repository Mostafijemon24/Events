import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { fulfillOrder } from "@/lib/orders";
import { applyPromo, platformFeeCents } from "@/lib/promo";
import { Prisma } from "@prisma/client";

export async function fulfillPaidStripeSession(sessionId: string) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  const stripe = new Stripe(key);
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid") return null;
  const order = session.metadata?.orderId
    ? await prisma.order.findUnique({ where: { id: session.metadata.orderId } })
    : await prisma.order.findFirst({ where: { stripeSessionId: session.id } });
  if (!order) return null;
  const paymentId =
    typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (paymentId && order.stripePaymentId !== paymentId) {
    await prisma.order.update({
      where: { id: order.id },
      data: { stripePaymentId: paymentId },
    });
  }
  return fulfillOrder(order.id);
}

export type CheckoutItem = { ticketTypeId: string; quantity: number };

export type CheckoutInput = {
  eventId: string;
  email: string;
  name: string;
  promoCode?: string;
  items: CheckoutItem[];
  answers?: Record<string, unknown>;
  formId?: string;
};

export async function createCheckout(input: CheckoutInput) {
  const event = await prisma.event.findUnique({
    where: { id: input.eventId },
    include: { ticketTypes: true },
  });
  if (!event || event.status === "DRAFT" || event.status === "CANCELLED") {
    return { error: "Event unavailable", status: 404 as const };
  }

  const lineItems: { ticket: (typeof event.ticketTypes)[number]; quantity: number }[] = [];
  let subtotal = 0;
  for (const item of input.items) {
    const ticket = event.ticketTypes.find((t) => t.id === item.ticketTypeId);
    if (!ticket || !ticket.onSale) return { error: "Ticket unavailable", status: 400 as const };
    if (ticket.soldCount + item.quantity > ticket.capacity) {
      return { error: `Not enough ${ticket.name} tickets remaining`, status: 400 as const };
    }
    subtotal += ticket.priceCents * item.quantity;
    lineItems.push({ ticket, quantity: item.quantity });
  }

  const discount = applyPromo(subtotal, input.promoCode);
  if (input.promoCode?.trim() && discount === 0) {
    return { error: "Promo code is not valid", status: 400 as const };
  }
  const fee = platformFeeCents(subtotal - discount);
  const total = Math.max(0, subtotal - discount + fee);

  const order = await prisma.order.create({
    data: {
      eventId: event.id,
      email: input.email.toLowerCase(),
      name: input.name,
      status: "PENDING",
      subtotalCents: subtotal,
      discountCents: discount,
      feeCents: fee,
      totalCents: total,
      promoCode: input.promoCode || null,
      items: {
        create: lineItems.map((l) => ({
          ticketTypeId: l.ticket.id,
          quantity: l.quantity,
          unitCents: l.ticket.priceCents,
        })),
      },
    },
  });

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const allowDevCheckout = process.env.ALLOW_DEV_CHECKOUT === "true";

  if (total > 0) {
    if (!stripeKey) {
      if (!allowDevCheckout) {
        return {
          error: "Card payments are not configured. Set STRIPE_SECRET_KEY or use a free ticket.",
          status: 503 as const,
        };
      }
      const answers = input.answers as Prisma.InputJsonValue | undefined;
      const fulfilled = await fulfillOrder(order.id, { answers, formId: input.formId });
      return {
        code: fulfilled?.code,
        qrToken: fulfilled?.qrToken,
        orderId: order.id,
        slug: event.slug,
        registrationId: fulfilled?.id,
      };
    }
    const stripe = new Stripe(stripeKey);
    const origin = process.env.AUTH_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: input.email,
      success_url: `${origin}/e/${event.slug}/confirm?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/e/${event.slug}`,
      metadata: { orderId: order.id },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: total,
            product_data: { name: `${event.name} registration` },
          },
        },
      ],
    });
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id },
    });
    return { url: session.url, orderId: order.id, slug: event.slug };
  }

  const answers = input.answers as Prisma.InputJsonValue | undefined;
  const fulfilled = await fulfillOrder(order.id, { answers, formId: input.formId });
  return {
    code: fulfilled?.code,
    qrToken: fulfilled?.qrToken,
    orderId: order.id,
    slug: event.slug,
    registrationId: fulfilled?.id,
  };
}
