import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { FormRuntime } from "@/components/forms/FormRuntime";
import { toRuntimeForm } from "@/lib/pages/load";

export default async function PublicFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const form = await prisma.form.findFirst({
    where: { OR: [{ id }, { slug: id }], status: "ACTIVE" },
    include: {
      fields: { orderBy: { sortOrder: "asc" } },
      event: { include: { ticketTypes: true, agendaItems: true } },
    },
  });
  if (!form) notFound();
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", padding: "40px 20px 80px" }}>
      <div className="card" style={{ maxWidth: 560, margin: "0 auto", padding: "28px 26px" }}>
        <FormRuntime form={toRuntimeForm(form, form.event, { live: true })} />
      </div>
    </div>
  );
}
