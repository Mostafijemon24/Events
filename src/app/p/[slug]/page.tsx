import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { TemplateEditor } from "@/components/templates/TemplateEditor";

export default async function PublicIndustryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await prisma.industryPage.findFirst({ where: { slug } });
  if (!page) notFound();
  return (
    <TemplateEditor
      publicMode
      page={{
        id: page.id,
        slug: page.slug,
        label: page.label,
        layout: page.layout,
        accent: page.accent,
        soft: page.soft,
        content: page.content,
        heroImageUrl: page.heroImageUrl,
      }}
    />
  );
}
