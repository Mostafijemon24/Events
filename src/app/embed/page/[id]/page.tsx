import { notFound } from "next/navigation";
import { PageRuntime } from "@/components/pages/PageRuntime";
import { loadEventPagePayload } from "@/lib/pages/load";
import { DEFAULT_PAGE_BLOCKS } from "@/lib/pages/catalog";

export default async function EmbedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const packed = await loadEventPagePayload({ id }).catch(() => null);
  const bySlug = packed ?? (await loadEventPagePayload({ slug: id }));
  if (!bySlug || !bySlug.event.pagePublished) notFound();
  if (bySlug.event.visibility === "PRIVATE" || bySlug.event.status === "DRAFT") notFound();
  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh", padding: 16 }}>
      <PageRuntime
        event={bySlug.payload}
        blocks={bySlug.blocks?.length ? bySlug.blocks : DEFAULT_PAGE_BLOCKS}
        forms={bySlug.forms}
      />
    </div>
  );
}
