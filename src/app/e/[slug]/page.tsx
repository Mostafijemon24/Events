import { notFound } from "next/navigation";
import { PublicEvent } from "@/components/public/PublicEvent";
import { PageRuntime } from "@/components/pages/PageRuntime";
import { loadEventPagePayload } from "@/lib/pages/load";
import { DEFAULT_PAGE_BLOCKS } from "@/lib/pages/catalog";

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const packed = await loadEventPagePayload({ slug });
  if (!packed) notFound();
  const { event, payload, forms, blocks } = packed;
  if (event.visibility === "PRIVATE" || event.status === "DRAFT") notFound();

  if (event.pagePublished) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", padding: "16px 16px 60px" }}>
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          <PageRuntime event={payload} blocks={blocks?.length ? blocks : DEFAULT_PAGE_BLOCKS} forms={forms} />
        </div>
      </div>
    );
  }

  return (
    <PublicEvent
      event={{
        id: payload.id,
        slug: payload.slug,
        name: payload.name,
        tagline: payload.tagline,
        description: payload.description,
        venue: payload.venue,
        city: payload.city,
        status: payload.status,
        banner: payload.banner,
        startsAt: payload.startsAt,
        timezone: payload.timezone,
        tickets: payload.tickets,
        speakers: payload.speakers,
        agenda: payload.agenda,
        sponsors: payload.sponsors,
        faqs: payload.faqs,
      }}
    />
  );
}
