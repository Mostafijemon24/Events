import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { notFound } from "next/navigation";
import { TemplateEditor } from "@/components/templates/TemplateEditor";

export default async function TemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  const session = await requireSession();
  const { slug } = await params;
  const page = await prisma.industryPage.findFirst({
    where: { workspaceId: session.user.workspaceId, slug },
  });
  if (!page) notFound();
  return <TemplateEditor page={{ id: page.id, slug: page.slug, label: page.label, layout: page.layout, accent: page.accent, soft: page.soft, content: page.content, heroImageUrl: page.heroImageUrl }} />;
}
