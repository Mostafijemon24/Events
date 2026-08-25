import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { FormRuntime } from "@/components/forms/FormRuntime";
import { toRuntimeForm } from "@/lib/pages/load";

export default async function EmbedFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const form = await prisma.form.findFirst({
    where: { OR: [{ id }, { slug: id }], status: "ACTIVE" },
    include: { fields: { orderBy: { sortOrder: "asc" } }, event: { include: { ticketTypes: true, agendaItems: true } } },
  });
  if (!form) notFound();
  return (
    <div style={{ padding: 16, background: "var(--bg)", minHeight: "100vh" }}>
      <FormRuntime form={toRuntimeForm(form, form.event, { live: true })} compact />
    </div>
  );
}
