import type { EventCategory, Visibility } from "@prisma/client";

export const CATEGORY_MAP: Record<string, EventCategory> = {
  Conference: "CONFERENCE",
  Workshop: "WORKSHOP",
  Summit: "SUMMIT",
  Meetup: "MEETUP",
  Retreat: "RETREAT",
  Webinar: "WEBINAR",
  "Graduation Ceremony": "GRADUATION",
  "Wedding Program": "WEDDING",
};

export function parseCategory(raw: string): EventCategory {
  return CATEGORY_MAP[raw] ?? "CONFERENCE";
}

export function parseVisibility(raw?: string): Visibility {
  const first = (raw || "PUBLIC").split(" ")[0]!.toUpperCase();
  if (first === "PUBLIC" || first === "UNLISTED" || first === "PRIVATE") return first;
  return "PUBLIC";
}
