import { NextResponse } from "next/server";
import { z } from "zod";
import { createCheckout } from "@/lib/checkout";

const schema = z.object({
  eventId: z.string(),
  email: z.string().email(),
  name: z.string().min(1),
  promoCode: z.string().optional(),
  items: z.array(z.object({ ticketTypeId: z.string(), quantity: z.number().int().min(1).max(20) })).min(1),
  answers: z.record(z.string(), z.unknown()).optional(),
  formId: z.string().optional(),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid checkout payload" }, { status: 400 });
  const result = await createCheckout(parsed.data);
  if ("error" in result && result.error) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}
