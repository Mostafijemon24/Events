import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { notFound } from "next/navigation";
import { PageBuilder } from "@/components/pages/PageBuilder";
import { loadEventPagePayload, toRuntimeForm } from "@/lib/pages/load";

export default async function EventPageBuilder({ params }: { params: Promise<{ slug: string }> }) {
  const session = await requireSession();
  const { slug } = await params;
  const packed = await loadEventPagePayload({ slug }, { draft: true });
  if (!packed || packed.event.workspaceId !== session.user.workspaceId) notFound();

  const extraForms = await prisma.form.findMany({
    where: { workspaceId: session.user.workspaceId, status: "ACTIVE" },
    include: { fields: { orderBy: { sortOrder: "asc" } }, event: { include: { ticketTypes: true, agendaItems: true } } },
  });
  const forms = extraForms.map((f) => toRuntimeForm(f, f.event, { live: true }));

  return (
    <PageBuilder
      event={packed.payload}
      initialBlocks={packed.blocks}
      published={packed.event.pagePublished}
      forms={forms}
    />
  );
}
