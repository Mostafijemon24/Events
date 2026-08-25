"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseCategory, parseVisibility } from "@/lib/categories";
import type { EventCategory, EventStatus } from "@prisma/client";

const eventSchema = z.object({
  name: z.string().min(3),
  category: z.string(),
  description: z.string().optional(),
  visibility: z.string().optional(),
  organizer: z.string().optional(),
  startsAt: z.string(),
  endsAt: z.string(),
  venueName: z.string().optional(),
  venueAddress: z.string().optional(),
  city: z.string().optional(),
  timezone: z.string().optional(),
  virtual: z.boolean().optional(),
  capacity: z.number().optional(),
  publish: z.boolean().optional(),
});

export async function createEvent(input: unknown) {
  const session = await requireSession();
  const data = eventSchema.parse(input);
  const slug = data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") + "-" + Date.now().toString().slice(-4);

  const event = await prisma.event.create({
    data: {
      workspaceId: session.user.workspaceId,
      name: data.name,
      slug,
      description: data.description || "",
      category: parseCategory(data.category),
      status: data.publish ? "REGISTRATION_OPEN" : "DRAFT",
      visibility: parseVisibility(data.visibility),
      organizer: data.organizer || "Nexus Events",
      venueName: data.venueName,
      venueAddress: data.venueAddress,
      city: data.city,
      timezone: data.timezone || "America/Los_Angeles",
      startsAt: new Date(data.startsAt),
      endsAt: new Date(data.endsAt),
      virtual: !!data.virtual,
      capacity: data.capacity || 1000,
    },
  });

  await prisma.ticketType.createMany({
    data: [
      { eventId: event.id, name: "General Admission", priceCents: 14900, capacity: 500, sortOrder: 0 },
      { eventId: event.id, name: "Pro Pass", priceCents: 34900, capacity: 200, sortOrder: 1 },
      { eventId: event.id, name: "VIP", priceCents: 89900, capacity: 80, sortOrder: 2 },
    ],
  });

  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: data.publish ? "Published" : "Created",
    resource: "Event",
    details: event.name,
  });
  revalidatePath("/events");
  revalidatePath("/");
  redirect(`/events/${event.slug}`);
}

export async function publishEvent(id: string) {
  const session = await requireSession();
  const ev = await prisma.event.findFirst({ where: { id, workspaceId: session.user.workspaceId } });
  if (!ev) return;
  const nextStatus: EventStatus =
    ev.status === "DRAFT" || ev.status === "PUBLISHED" ? "REGISTRATION_OPEN" : ev.status === "REGISTRATION_OPEN" ? "LIVE" : ev.status;
  await prisma.event.update({
    where: { id },
    data: { status: nextStatus },
  });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Published",
    resource: "Event",
    details: ev.name,
  });
  revalidatePath(`/events/${ev.slug}`);
  revalidatePath("/events");
  revalidatePath("/");
}

export async function toggleEventTask(id: string) {
  const session = await requireSession();
  const task = await prisma.eventTask.findUnique({ where: { id }, include: { event: true } });
  if (!task || task.event.workspaceId !== session.user.workspaceId) return;
  await prisma.eventTask.update({ where: { id }, data: { done: !task.done } });
  revalidatePath(`/events/${task.event.slug}`);
}

export async function updateEventSettings(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const ev = await prisma.event.findFirst({ where: { id, workspaceId: session.user.workspaceId } });
  if (!ev) return;
  await prisma.event.update({
    where: { id },
    data: {
      name: String(formData.get("name") ?? ev.name),
      description: String(formData.get("description") ?? ev.description),
      organizer: String(formData.get("organizer") ?? ev.organizer),
      venueName: String(formData.get("venueName") ?? "") || null,
      venueAddress: String(formData.get("venueAddress") ?? "") || null,
      city: String(formData.get("city") ?? "") || null,
      timezone: String(formData.get("timezone") ?? ev.timezone),
      capacity: Number(formData.get("capacity") || ev.capacity),
      virtual: formData.get("virtual") === "on",
    },
  });
  revalidatePath(`/events/${ev.slug}`);
  revalidatePath("/events");
  revalidatePath("/");
}

export async function saveDraftEvent(input: unknown) {
  const session = await requireSession();
  const data = eventSchema.partial().extend({ name: z.string().min(1) }).parse(input);
  const slug = data.name!.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-draft";
  const existing = await prisma.event.findFirst({ where: { workspaceId: session.user.workspaceId, slug } });
  const payload = {
    workspaceId: session.user.workspaceId,
    name: data.name!,
    slug,
    description: data.description || "",
    category: "CONFERENCE" as EventCategory,
    status: "DRAFT" as EventStatus,
    organizer: data.organizer || "Nexus Events",
    startsAt: data.startsAt ? new Date(data.startsAt) : new Date(),
    endsAt: data.endsAt ? new Date(data.endsAt) : new Date(),
    venueName: data.venueName,
    city: data.city,
    timezone: data.timezone || "America/Los_Angeles",
    capacity: data.capacity || 1000,
  };
  if (existing) await prisma.event.update({ where: { id: existing.id }, data: payload });
  else await prisma.event.create({ data: payload });
  revalidatePath("/events");
  return { ok: true };
}
