import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { DEFAULT_FORM_STEPS } from "@/lib/forms/catalog";
import { parseSteps, toPublishedSchema } from "@/lib/forms/codec";
import { formPayloadSchema, persistFormFields, toCanvasFields, uniqueFormSlug } from "@/lib/forms/persist";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = formPayloadSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid form" }, { status: 400 });
  const fields = toCanvasFields(parsed.data.fields);
  const publish = parsed.data.publish === true;
  const slug = await uniqueFormSlug(session.user.workspaceId, parsed.data.name);
  const steps = parsed.data.steps?.length ? parsed.data.steps : DEFAULT_FORM_STEPS;
  const form = await prisma.form.create({
    data: {
      workspaceId: session.user.workspaceId,
      name: parsed.data.name,
      description: parsed.data.description,
      eventId: parsed.data.eventId || null,
      slug,
      steps,
      status: publish ? "ACTIVE" : parsed.data.status ?? "DRAFT",
      publishedVersion: publish ? 1 : 0,
      publishedAt: publish ? new Date() : null,
    },
  });
  const saved = await persistFormFields(form.id, fields);
  if (publish) {
    await prisma.form.update({
      where: { id: form.id },
      data: { publishedSchema: toPublishedSchema(1, parseSteps(steps, DEFAULT_FORM_STEPS), saved) },
    });
  }
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Created",
    resource: "Form",
    details: form.name,
  });
  return NextResponse.json({ ...form, fields: saved, steps, publishedVersion: publish ? 1 : 0 });
}
