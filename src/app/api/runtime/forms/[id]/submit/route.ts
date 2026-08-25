import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createCheckout } from "@/lib/checkout";
import { fieldVisible } from "@/lib/forms/codec";
import { resolveFormFields } from "@/lib/pages/load";
import { initials, avatarColor } from "@/lib/format";
import { claimFromFormAnswers } from "@/lib/events/claim";

const schema = z.object({
  answers: z.record(z.string(), z.unknown()),
  items: z.array(z.object({ ticketTypeId: z.string(), quantity: z.number().int().min(1).max(20) })).optional(),
  promoCode: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid submission" }, { status: 400 });

  const form = await prisma.form.findFirst({
    where: { OR: [{ id }, { slug: id }], status: "ACTIVE" },
    include: { fields: { orderBy: { sortOrder: "asc" } }, event: { include: { ticketTypes: true } } },
  });
  if (!form) return NextResponse.json({ error: "Form not found" }, { status: 404 });

  const resolved = resolveFormFields(form, true);
  const fields = resolved.fields;
  const answers = parsed.data.answers;
  for (const field of fields) {
    if (!field.required) continue;
    if (!fieldVisible(field, answers, fields)) continue;
    if (field.kind === "heading" || field.kind === "divider" || field.kind === "spacer" || field.kind === "paragraph" || field.kind === "image") continue;
    if (field.kind === "business" && field.type === "payment") continue;
    const value = answers[field.id];
    if (value == null || value === "" || value === false) {
      return NextResponse.json({ error: `${field.label} is required` }, { status: 400 });
    }
  }

  const emailField = fields.find((f) => f.type === "email");
  const nameField = fields.find((f) => f.type === "text" || /name/i.test(f.label));
  const email = String(emailField ? answers[emailField.id] ?? "" : answers.email ?? "").trim().toLowerCase();
  const name = String(nameField ? answers[nameField.id] ?? "" : answers.name ?? "").trim();
  if (!email || !email.includes("@")) return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  const promoField = fields.find((f) => f.type === "promo");
  const promoCode = parsed.data.promoCode || (promoField ? String(answers[promoField.id] ?? "") : undefined);

  const ticketField = fields.find((f) => f.type === "ticket");
  let items = parsed.data.items ?? [];
  if (!items.length && ticketField) {
    const picked = answers[ticketField.id];
    if (typeof picked === "string" && picked) items = [{ ticketTypeId: picked, quantity: 1 }];
    else if (picked && typeof picked === "object" && "ticketTypeId" in (picked as object)) {
      const p = picked as { ticketTypeId: string; quantity?: number };
      items = [{ ticketTypeId: p.ticketTypeId, quantity: p.quantity ?? 1 }];
    }
  }

  if (form.eventId) {
    try {
      await claimFromFormAnswers(form.eventId, form.id, answers);
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : "Selection is no longer available" }, { status: 409 });
    }
  }

  if (items.length && form.eventId) {
    const result = await createCheckout({
      eventId: form.eventId,
      email,
      name,
      items,
      promoCode,
      answers,
      formId: form.id,
    });
    if ("error" in result && result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  }

  const workspaceId = form.workspaceId;
  let contact = await prisma.contact.findUnique({
    where: { workspaceId_email: { workspaceId, email } },
  });
  if (!contact) {
    contact = await prisma.contact.create({
      data: {
        workspaceId,
        name,
        email,
        initials: initials(name),
        avatarColor: avatarColor(Date.now()),
        consent: fields.some((f) => f.type === "consent" && answers[f.id]) ? "SUBSCRIBED" : "UNKNOWN",
      },
    });
  }
  const submission = await prisma.formSubmission.create({
    data: {
      formId: form.id,
      version: resolved.version || form.publishedVersion || null,
      payload: { ...answers, name, email, contactId: contact.id },
    },
  });
  return NextResponse.json({ submissionId: submission.id, contactId: contact.id });
}
