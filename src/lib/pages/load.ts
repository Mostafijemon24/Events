import { prisma } from "@/lib/prisma";
import { money } from "@/lib/format";
import { dbFieldToCanvas, parsePublishedSchema, parseSteps } from "@/lib/forms/codec";
import type { FormCanvasField } from "@/lib/forms/types";
import type { PageEventData } from "@/components/pages/PageRuntime";
import type { RuntimeForm } from "@/components/forms/FormRuntime";
import { parsePageSchema } from "@/lib/pages/catalog";
import { parseEventModules, seatingCells, tableCells } from "@/lib/events/modules";

type FormRow = {
  id: string;
  name: string;
  slug: string | null;
  steps: unknown;
  publishedSchema?: unknown;
  publishedVersion?: number;
  fields: { id: string; type: string; label: string; required: boolean; options: unknown; sortOrder: number }[];
};

export function resolveFormFields(form: FormRow, live: boolean): { steps: string[]; fields: FormCanvasField[]; version: number } {
  if (live) {
    const snap = parsePublishedSchema(form.publishedSchema);
    if (snap) return { steps: snap.steps, fields: snap.fields, version: snap.version };
  }
  return {
    steps: parseSteps(form.steps, ["Form"]),
    fields: form.fields.map(dbFieldToCanvas),
    version: form.publishedVersion ?? 0,
  };
}

export async function loadEventPagePayload(where: { id?: string; slug?: string }, opts?: { draft?: boolean }) {
  const event = await prisma.event.findFirst({
    where: where.id ? { id: where.id } : { slug: where.slug },
    include: {
      ticketTypes: { orderBy: { sortOrder: "asc" } },
      speakers: { orderBy: { sortOrder: "asc" } },
      agendaItems: { orderBy: { sortOrder: "asc" } },
      sponsors: { orderBy: { sortOrder: "asc" } },
      faqs: { orderBy: { sortOrder: "asc" } },
      forms: { where: { status: "ACTIVE" }, include: { fields: { orderBy: { sortOrder: "asc" } } } },
    },
  });
  if (!event) return null;
  const blocks = opts?.draft
    ? parsePageSchema(event.pageDraft) ?? parsePageSchema(event.pageSchema)
    : parsePageSchema(event.pageSchema);
  return {
    event,
    payload: toPageEventData(event),
    forms: event.forms.map((f) => toRuntimeForm(f, event, { live: !opts?.draft })),
    blocks,
  };
}

export function toPageEventData(event: {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string;
  venueName: string | null;
  city: string | null;
  status: string;
  banner: string;
  accent: string;
  startsAt: Date;
  endsAt: Date;
  timezone: string;
  modules?: unknown;
  ticketTypes: { id: string; name: string; description: string | null; groupName: string; priceCents: number; capacity: number; soldCount: number; onSale: boolean; badge: string | null }[];
  speakers: { id: string; name: string; role: string; initials: string; color: string }[];
  agendaItems: { id: string; startsAt: string; duration: string; title: string; who: string; type: string; typeColor: string }[];
  sponsors: { id: string; tier: string; name: string }[];
  faqs: { id: string; question: string; answer: string }[];
}): PageEventData {
  const modules = parseEventModules(event.modules);
  return {
    id: event.id,
    slug: event.slug,
    name: event.name,
    tagline: event.tagline ?? event.description.slice(0, 140),
    description: event.description,
    venue: event.venueName ?? "",
    city: event.city ?? "",
    status: event.status,
    banner: event.banner,
    accent: event.accent,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    timezone: event.timezone,
    tickets: event.ticketTypes.map((t) => ({
      id: t.id,
      name: t.name,
      desc: t.description ?? "",
      group: t.groupName,
      priceLabel: t.priceCents === 0 ? "Free" : money(t.priceCents),
      priceCents: t.priceCents,
      remain: Math.max(0, t.capacity - t.soldCount),
      onSale: t.onSale,
      badge: t.badge,
    })),
    speakers: event.speakers,
    agenda: event.agendaItems,
    sponsors: event.sponsors,
    faqs: event.faqs,
    seats: seatingCells(modules),
    tables: tableCells(modules),
    poll: modules.poll ?? null,
    rooms: modules.rooms ?? [],
    modules,
  };
}

export function toRuntimeForm(
  form: FormRow,
  event?: {
    id: string;
    slug: string;
    ticketTypes: { id: string; name: string; priceCents: number; capacity: number; soldCount: number; onSale: boolean }[];
    agendaItems?: { id: string; title: string; startsAt: string }[];
    modules?: unknown;
  } | null,
  opts?: { live?: boolean },
): RuntimeForm {
  const resolved = resolveFormFields(form, opts?.live !== false);
  const modules = parseEventModules(event?.modules ?? null);
  return {
    id: form.id,
    name: form.name,
    slug: form.slug,
    steps: resolved.steps,
    fields: resolved.fields,
    publishedVersion: resolved.version,
    event: event
      ? {
          id: event.id,
          slug: event.slug,
          tickets: event.ticketTypes.filter((t) => t.onSale).map((t) => ({
            id: t.id,
            name: t.name,
            priceCents: t.priceCents,
            remain: Math.max(0, t.capacity - t.soldCount),
          })),
          sessions: (event.agendaItems ?? []).map((a) => ({ id: a.id, label: a.title, startsAt: a.startsAt })),
          seats: seatingCells(modules),
          tables: tableCells(modules),
        }
      : null,
  };
}
