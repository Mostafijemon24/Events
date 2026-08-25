import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { notFound } from "next/navigation";
import { FormBuilder } from "@/components/forms/FormBuilder";
import { dbFieldToCanvas, fieldsFromTemplate, parseSteps, newCanvasField } from "@/lib/forms/codec";
import { DEFAULT_FORM_STEPS } from "@/lib/forms/catalog";
import { parseEventModules, seatingCells, tableCells } from "@/lib/events/modules";

export default async function FormBuilderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const { template } = await searchParams;
  const form = id === "new"
    ? null
    : await prisma.form.findFirst({
        where: { id, workspaceId: session.user.workspaceId },
        include: { fields: { orderBy: { sortOrder: "asc" } } },
      });
  if (id !== "new" && !form) notFound();

  const events = await prisma.event.findMany({
    where: { workspaceId: session.user.workspaceId },
    select: { id: true, name: true },
    orderBy: { startsAt: "desc" },
  });

  const templated = id === "new" ? fieldsFromTemplate(template) : null;
  const linkedEventId = form?.eventId ?? null;
  const linkedEvent = linkedEventId
    ? await prisma.event.findFirst({
        where: { id: linkedEventId },
        include: {
          ticketTypes: { where: { onSale: true }, orderBy: { sortOrder: "asc" } },
          agendaItems: { orderBy: { sortOrder: "asc" } },
        },
      })
    : null;

  const fields = form
    ? form.fields.map(dbFieldToCanvas)
    : templated?.fields ?? [newCanvasField("text", 0), newCanvasField("email", 0), newCanvasField("text", 0)].map((f, i) => {
        const labels = ["Full name", "Work email", "Company"];
        return { ...f, label: labels[i] ?? f.label, required: i < 2 };
      });

  const modules = parseEventModules(linkedEvent?.modules);

  return (
    <FormBuilder
      formId={form?.id ?? null}
      initialName={form?.name ?? templated?.name ?? "Registration form"}
      initialSlug={form?.slug ?? ""}
      initialStatus={form?.status ?? "DRAFT"}
      initialVersion={form?.publishedVersion ?? 0}
      initialFields={fields}
      initialSteps={parseSteps(form?.steps, DEFAULT_FORM_STEPS)}
      eventId={form?.eventId ?? null}
      events={events}
      tickets={(linkedEvent?.ticketTypes ?? []).map((t) => ({
        id: t.id,
        name: t.name,
        priceCents: t.priceCents,
        remain: Math.max(0, t.capacity - t.soldCount),
      }))}
      sessions={(linkedEvent?.agendaItems ?? []).map((a) => ({ id: a.id, label: a.title, startsAt: a.startsAt }))}
      seats={seatingCells(modules)}
      tables={tableCells(modules)}
    />
  );
}
