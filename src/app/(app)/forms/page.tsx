import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { FormsBoard } from "@/components/forms/FormsBoard";

export default async function FormsPage() {
  const session = await requireSession();
  const forms = await prisma.form.findMany({
    where: { workspaceId: session.user.workspaceId },
    include: { event: true, _count: { select: { fields: true, submissions: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <FormsBoard
      forms={forms.map((f) => ({
        id: f.id,
        name: f.name,
        status: f.status,
        eventName: f.event?.name ?? null,
        fields: f._count.fields,
        submissions: f._count.submissions,
      }))}
    />
  );
}
