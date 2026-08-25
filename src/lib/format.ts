import { format, formatDistanceToNowStrict } from "date-fns";

export function money(cents: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: cents % 100 === 0 && Math.abs(cents) >= 100000 ? 0 : 0,
  }).format(cents / 100);
}

export function moneyCompact(cents: number) {
  const v = cents / 100;
  if (Math.abs(v) >= 1_000_000) return `$${(v / 1_000_000).toFixed(2).replace(/\.00$/, "")}M`.replace(/(\.\d)0M/, "$1M");
  if (Math.abs(v) >= 1_000) return `$${Math.round(v / 1000)}K`;
  return `$${v.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export function num(n: number) {
  return n.toLocaleString("en-US");
}

export function pct(part: number, whole: number, digits = 1) {
  if (!whole) return "0%";
  return `${((part / whole) * 100).toFixed(digits)}%`;
}

export function fmtDate(d: Date | string) {
  return format(new Date(d), "MMM d");
}

export function fmtDateLong(d: Date | string) {
  return format(new Date(d), "MMM d, yyyy");
}

export function relative(d: Date | string) {
  return formatDistanceToNowStrict(new Date(d), { addSuffix: true })
    .replace(" seconds", "s")
    .replace(" second", "s")
    .replace(" minutes", " min")
    .replace(" minute", " min")
    .replace(" hours", " hr")
    .replace(" hour", " hr")
    .replace(" days", "d")
    .replace(" day", "d");
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function eventStatusLabel(status: string) {
  const map: Record<string, string> = {
    DRAFT: "Draft",
    PUBLISHED: "Published",
    REGISTRATION_OPEN: "Registration open",
    STARTS_SOON: "Starts soon",
    LIVE: "Live",
    ENDED: "Ended",
    CANCELLED: "Cancelled",
  };
  return map[status] ?? status;
}

export function categoryLabel(c: string) {
  const map: Record<string, string> = {
    CONFERENCE: "Conference",
    WORKSHOP: "Workshop",
    SUMMIT: "Summit",
    MEETUP: "Meetup",
    RETREAT: "Retreat",
    WEBINAR: "Webinar",
    GRADUATION: "Graduation Ceremony",
    WEDDING: "Wedding Program",
  };
  return map[c] ?? c;
}

export const AVATARS = ["#5b57d6", "#1a9d54", "#2f6fed", "#c67c05", "#a24bc4", "#d4693d", "#0e9aa7"];

export function avatarColor(i: number) {
  return AVATARS[i % AVATARS.length]!;
}
