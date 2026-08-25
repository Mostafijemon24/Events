export type NavKey =
  | "dashboard"
  | "events"
  | "registrations"
  | "attendees"
  | "checkin"
  | "tickets"
  | "forms"
  | "payments"
  | "audience"
  | "marketing"
  | "analytics"
  | "settings"
  | "audit"
  | "hpages"
  | "pages"
  | "createEvent"
  | "eventOverview"
  | "contact"
  | "formBuilder"
  | "pageBuilder"
  | "segment"
  | "automationBuilder"
  | "campaignBuilder"
  | "publicEvent";

export const PAGE_META: Record<
  string,
  { title: string; root: string; leaf: string }
> = {
  dashboard: { title: "Dashboard", root: "Home", leaf: "" },
  events: { title: "Events", root: "Home", leaf: "Events" },
  createEvent: { title: "Create Event", root: "Events", leaf: "New event" },
  eventOverview: { title: "Event overview", root: "Events", leaf: "Overview" },
  registrations: { title: "Registrations", root: "Home", leaf: "Registrations" },
  attendees: { title: "Attendees & Contacts", root: "Home", leaf: "Attendees" },
  checkin: { title: "Check-in & Attendance", root: "Home", leaf: "Check-in" },
  contact: { title: "Contact", root: "Attendees", leaf: "Profile" },
  segment: { title: "Segment Builder", root: "Audience", leaf: "New segment" },
  formBuilder: { title: "Form Builder", root: "Forms", leaf: "Editor" },
  pageBuilder: { title: "Page Builder", root: "Events", leaf: "Public page" },
  pages: { title: "Page Builder", root: "Home", leaf: "Pages" },
  automationBuilder: { title: "Automation Builder", root: "Marketing", leaf: "Automation" },
  campaignBuilder: { title: "New Campaign", root: "Marketing", leaf: "Campaign" },
  tickets: { title: "Tickets", root: "Home", leaf: "Tickets" },
  forms: { title: "Forms", root: "Home", leaf: "Forms" },
  payments: { title: "Payments", root: "Home", leaf: "Payments" },
  audience: { title: "Audience", root: "Home", leaf: "Audience" },
  marketing: { title: "Marketing", root: "Home", leaf: "Marketing" },
  analytics: { title: "Analytics", root: "Home", leaf: "Analytics" },
  settings: { title: "Settings", root: "Home", leaf: "Settings" },
  audit: { title: "Audit Logs", root: "Home", leaf: "Audit" },
  publicEvent: { title: "Public event page", root: "Events", leaf: "Public page" },
  hpages: { title: "Industry page templates", root: "Events", leaf: "Templates" },
};

export const NAV_MAIN: { href: string; key: NavKey; label: string; badge?: string }[] = [
  { href: "/", key: "dashboard", label: "Dashboard" },
  { href: "/events", key: "events", label: "Events" },
  { href: "/registrations", key: "registrations", label: "Registrations" },
  { href: "/attendees", key: "attendees", label: "Attendees" },
  { href: "/check-in", key: "checkin", label: "Check-in", badge: "Live" },
  { href: "/tickets", key: "tickets", label: "Tickets" },
  { href: "/forms", key: "forms", label: "Forms" },
  { href: "/payments", key: "payments", label: "Payments" },
  { href: "/audience", key: "audience", label: "Audience" },
  { href: "/marketing", key: "marketing", label: "Marketing" },
  { href: "/analytics", key: "analytics", label: "Analytics" },
];

export const NAV_SECONDARY: { href: string; key: NavKey; label: string }[] = [
  { href: "/settings", key: "settings", label: "Settings" },
  { href: "/audit", key: "audit", label: "Audit Logs" },
  { href: "/templates", key: "hpages", label: "Page templates" },
  { href: "/pages", key: "pages", label: "Page builder" },
];

export const SETTING_TABS = [
  { key: "organization", label: "Organization" },
  { key: "users", label: "Users" },
  { key: "roles", label: "Roles & Permissions" },
  { key: "integrations", label: "Integrations" },
  { key: "email", label: "Email" },
  { key: "payment", label: "Payment" },
  { key: "notifications", label: "Notifications" },
  { key: "security", label: "Security" },
  { key: "billing", label: "Billing" },
] as const;
