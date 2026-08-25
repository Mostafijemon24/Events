import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { DEFAULT_FORM_STEPS } from "@/lib/forms/catalog";
import { parseSteps, toPublishedSchema } from "@/lib/forms/codec";
import { formPayloadSchema, persistFormFields, toCanvasFields, uniqueFormSlug } from "@/lib/forms/persist";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const parsed = formPayloadSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid form" }, { status: 400 });
  const existing = await prisma.form.findFirst({ where: { id, workspaceId: session.user.workspaceId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const fields = toCanvasFields(parsed.data.fields);
  const publish = parsed.data.publish === true;
  const slug = existing.slug || (await uniqueFormSlug(session.user.workspaceId, parsed.data.name, id));
  const steps = parsed.data.steps?.length ? parsed.data.steps : parseSteps(existing.steps, DEFAULT_FORM_STEPS);
  const version = publish ? existing.publishedVersion + 1 : existing.publishedVersion;
  const saved = await persistFormFields(id, fields);
  const form = await prisma.form.update({
    where: { id },
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      eventId: parsed.data.eventId === undefined ? existing.eventId : parsed.data.eventId,
      slug,
      steps,
      status: publish ? "ACTIVE" : parsed.data.status ?? existing.status,
      publishedVersion: version,
      publishedAt: publish ? new Date() : existing.publishedAt,
      publishedSchema: publish ? toPublishedSchema(version, steps, saved) : existing.publishedSchema ?? undefined,
    },
  });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: publish ? "Published" : "Updated",
    resource: "Form",
    details: form.name,
  });
  return NextResponse.json({ ...form, fields: saved, steps });
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const form = await prisma.form.findFirst({
    where: { id, workspaceId: session.user.workspaceId },
    include: { fields: { orderBy: { sortOrder: "asc" } }, event: true },
  });
  if (!form) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(form);
}
