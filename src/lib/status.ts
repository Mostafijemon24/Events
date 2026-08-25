export type ChipTone = {
  bg: string;
  fg: string;
};

export const eventStatusChip = (status: string): ChipTone => {
  const m: Record<string, ChipTone> = {
    Live: { bg: "var(--success-soft)", fg: "var(--success)" },
    LIVE: { bg: "var(--success-soft)", fg: "var(--success)" },
    "Registration open": { bg: "var(--info-soft)", fg: "var(--info)" },
    REGISTRATION_OPEN: { bg: "var(--info-soft)", fg: "var(--info)" },
    Published: { bg: "var(--info-soft)", fg: "var(--info)" },
    PUBLISHED: { bg: "var(--info-soft)", fg: "var(--info)" },
    Draft: { bg: "var(--surface-3)", fg: "var(--text-2)" },
    DRAFT: { bg: "var(--surface-3)", fg: "var(--text-2)" },
    Ended: { bg: "var(--surface-3)", fg: "var(--text-3)" },
    ENDED: { bg: "var(--surface-3)", fg: "var(--text-3)" },
    "Starts soon": { bg: "var(--warning-soft)", fg: "var(--warning)" },
    STARTS_SOON: { bg: "var(--warning-soft)", fg: "var(--warning)" },
    CANCELLED: { bg: "var(--error-soft)", fg: "var(--error)" },
  };
  return m[status] ?? m.Draft;
};

export const ticketChip = (t: string): ChipTone => {
  const m: Record<string, ChipTone> = {
    VIP: { bg: "#f2ecfb", fg: "#8a4bc9" },
    "Pro Pass": { bg: "var(--primary-soft)", fg: "var(--primary)" },
    Pro: { bg: "var(--primary-soft)", fg: "var(--primary)" },
    General: { bg: "var(--surface-3)", fg: "var(--text-2)" },
    "General Admission": { bg: "var(--surface-3)", fg: "var(--text-2)" },
    Group: { bg: "var(--info-soft)", fg: "var(--info)" },
  };
  return m[t] ?? m.General;
};

export const payChip = (p: string): ChipTone => {
  const m: Record<string, ChipTone> = {
    Paid: { bg: "var(--success-soft)", fg: "var(--success)" },
    PAID: { bg: "var(--success-soft)", fg: "var(--success)" },
    Pending: { bg: "var(--warning-soft)", fg: "var(--warning)" },
    PENDING: { bg: "var(--warning-soft)", fg: "var(--warning)" },
    Failed: { bg: "var(--error-soft)", fg: "var(--error)" },
    FAILED: { bg: "var(--error-soft)", fg: "var(--error)" },
    Refunded: { bg: "var(--surface-3)", fg: "var(--text-3)" },
    REFUNDED: { bg: "var(--surface-3)", fg: "var(--text-3)" },
  };
  return m[p] ?? m.Pending;
};

export const attChip = (a: string): ChipTone => {
  const m: Record<string, ChipTone> = {
    "Checked in": { bg: "var(--success-soft)", fg: "var(--success)" },
    CHECKED_IN: { bg: "var(--success-soft)", fg: "var(--success)" },
    "Not yet": { bg: "var(--surface-3)", fg: "var(--text-3)" },
    NOT_YET: { bg: "var(--surface-3)", fg: "var(--text-3)" },
    "No show": { bg: "var(--error-soft)", fg: "var(--error)" },
    NO_SHOW: { bg: "var(--error-soft)", fg: "var(--error)" },
    "Checked out": { bg: "var(--info-soft)", fg: "var(--info)" },
    CHECKED_OUT: { bg: "var(--info-soft)", fg: "var(--info)" },
  };
  return m[a] ?? m["Not yet"];
};

export const stChip = (s: string): ChipTone => {
  const m: Record<string, ChipTone> = {
    Confirmed: { bg: "var(--success-soft)", fg: "var(--success)" },
    CONFIRMED: { bg: "var(--success-soft)", fg: "var(--success)" },
    Pending: { bg: "var(--warning-soft)", fg: "var(--warning)" },
    PENDING: { bg: "var(--warning-soft)", fg: "var(--warning)" },
    Cancelled: { bg: "var(--error-soft)", fg: "var(--error)" },
    CANCELLED: { bg: "var(--error-soft)", fg: "var(--error)" },
    Waitlist: { bg: "var(--info-soft)", fg: "var(--info)" },
    WAITLIST: { bg: "var(--info-soft)", fg: "var(--info)" },
    Sent: { bg: "var(--surface-3)", fg: "var(--text-2)" },
    SENT: { bg: "var(--surface-3)", fg: "var(--text-2)" },
    Scheduled: { bg: "var(--info-soft)", fg: "var(--info)" },
    SCHEDULED: { bg: "var(--info-soft)", fg: "var(--info)" },
    ARCHIVED: { bg: "var(--surface-3)", fg: "var(--text-2)" },
    Active: { bg: "var(--success-soft)", fg: "var(--success)" },
    ACTIVE: { bg: "var(--success-soft)", fg: "var(--success)" },
    Draft: { bg: "var(--surface-3)", fg: "var(--text-2)" },
    DRAFT: { bg: "var(--surface-3)", fg: "var(--text-2)" },
    Paused: { bg: "var(--warning-soft)", fg: "var(--warning)" },
    PAUSED: { bg: "var(--warning-soft)", fg: "var(--warning)" },
  };
  return m[s] ?? m.Pending;
};

export const actionChip = (a: string): ChipTone => {
  const m: Record<string, ChipTone> = {
    Created: { bg: "var(--success-soft)", fg: "var(--success)" },
    Updated: { bg: "var(--info-soft)", fg: "var(--info)" },
    Deleted: { bg: "var(--error-soft)", fg: "var(--error)" },
    Exported: { bg: "var(--surface-3)", fg: "var(--text-2)" },
    "Logged in": { bg: "var(--surface-3)", fg: "var(--text-3)" },
    Published: { bg: "var(--primary-soft)", fg: "var(--primary)" },
  };
  return m[a] ?? m.Updated;
};

export const roleColor: Record<string, string> = {
  Owner: "#5b57d6",
  OWNER: "#5b57d6",
  "Event Manager": "#1a9d54",
  EVENT_MANAGER: "#1a9d54",
  Marketing: "#a24bc4",
  MARKETING: "#a24bc4",
  "Check-in Staff": "#c67c05",
  CHECKIN_STAFF: "#c67c05",
  Viewer: "#8a909c",
  VIEWER: "#8a909c",
};

export function prettyEnum(v: string) {
  return v
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace("Checkin", "Check-in")
    .replace("Registration Open", "Registration open")
    .replace("Starts Soon", "Starts soon")
    .replace("Checked In", "Checked in")
    .replace("Not Yet", "Not yet")
    .replace("No Show", "No show")
    .replace("Checked Out", "Checked out")
    .replace("Logged In", "Logged in");
}
