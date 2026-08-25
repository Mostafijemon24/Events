import { NextResponse } from "next/server";
import Stripe from "stripe";
import { fulfillPaidStripeSession } from "@/lib/checkout";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!secret || !key) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Stripe webhook is not configured" }, { status: 503 });
    }
    return NextResponse.json({ received: true, skipped: true });
  }

  const stripe = new Stripe(key);
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.id) await fulfillPaidStripeSession(session.id);
  }

  return NextResponse.json({ received: true });
}
