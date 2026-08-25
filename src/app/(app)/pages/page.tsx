import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { PagesBoard } from "@/components/pages/PagesBoard";

export default async function PagesHubPage() {
  const session = await requireSession();
  const event = await prisma.event.findFirst({
    where: { workspaceId: session.user.workspaceId },
    orderBy: { startsAt: "desc" },
    select: { slug: true },
  });
  if (event) redirect(`/events/${event.slug}/page-builder`);

  return <PagesBoard events={[]} />;
}
