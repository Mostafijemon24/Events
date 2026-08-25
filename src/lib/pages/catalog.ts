export type PageCtx = "all" | "event" | "hotel" | "voting" | "survey";
export type PageArch =
  | "hero"
  | "text"
  | "meta"
  | "media"
  | "cta"
  | "grid"
  | "form"
  | "map"
  | "list"
  | "poll"
  | "countdown"
  | "divider"
  | "columns"
  | "pricing"
  | "testimonial"
  | "stats"
  | "room"
  | "qr";

export type PageWidgetDef = {
  key: string;
  label: string;
  cat: string;
  arch: PageArch;
  bind: string | null;
  ctx: PageCtx;
  gridKind?: string;
  listKind?: string;
  formKind?: string;
};

export type PageBlock = {
  id: string;
  key: string;
  hidden?: boolean;
  heading?: string;
  text?: string;
  formId?: string | null;
  cta?: string;
  showHeading?: boolean;
  width?: "contained" | "full";
  visibleDesktop?: boolean;
  visibleTablet?: boolean;
  visibleMobile?: boolean;
};

export const PAGE_WIDGETS: PageWidgetDef[] = [
  { key: "section", label: "Section", cat: "Layout", arch: "divider", bind: null, ctx: "all" },
  { key: "columns", label: "Columns", cat: "Layout", arch: "columns", bind: null, ctx: "all" },
  { key: "divider", label: "Divider / Spacer", cat: "Layout", arch: "divider", bind: null, ctx: "all" },
  { key: "heading", label: "Heading", cat: "Content", arch: "text", bind: null, ctx: "all" },
  { key: "about", label: "Rich Text", cat: "Content", arch: "text", bind: null, ctx: "all" },
  { key: "list", label: "Feature List", cat: "Content", arch: "list", bind: null, ctx: "all", listKind: "feature" },
  { key: "button", label: "Button", cat: "Content", arch: "cta", bind: null, ctx: "all" },
  { key: "faq", label: "FAQ", cat: "Content", arch: "list", bind: "Event › faqs", ctx: "all", listKind: "faq" },
  { key: "image", label: "Image", cat: "Media", arch: "media", bind: null, ctx: "all" },
  { key: "gallery", label: "Gallery", cat: "Media", arch: "media", bind: null, ctx: "all" },
  { key: "video", label: "Video", cat: "Media", arch: "media", bind: null, ctx: "all" },
  { key: "hero", label: "Hero", cat: "Marketing", arch: "hero", bind: null, ctx: "all" },
  { key: "cta", label: "CTA Banner", cat: "Marketing", arch: "cta", bind: null, ctx: "all" },
  { key: "features", label: "Feature Grid", cat: "Marketing", arch: "grid", bind: null, ctx: "all", gridKind: "features" },
  { key: "pricing", label: "Pricing Table", cat: "Marketing", arch: "pricing", bind: null, ctx: "all" },
  { key: "testimonial", label: "Testimonials", cat: "Marketing", arch: "testimonial", bind: null, ctx: "all" },
  { key: "stats", label: "Statistics", cat: "Marketing", arch: "stats", bind: null, ctx: "all" },
  { key: "logos", label: "Logo Cloud", cat: "Marketing", arch: "grid", bind: null, ctx: "all", gridKind: "sponsors" },
  { key: "countdown", label: "Countdown", cat: "Marketing", arch: "countdown", bind: "Event › start date", ctx: "all" },
  { key: "newsletter", label: "Newsletter", cat: "Marketing", arch: "form", bind: "Marketing › list", ctx: "all", formKind: "news" },
  { key: "leadform", label: "Lead Form", cat: "Forms", arch: "form", bind: "Form › lead", ctx: "all", formKind: "lead" },
  { key: "contact", label: "Contact Form", cat: "Forms", arch: "form", bind: "Form › contact", ctx: "all", formKind: "contact" },
  { key: "ehero", label: "Event Hero", cat: "Event", arch: "hero", bind: "Event › core", ctx: "event" },
  { key: "details", label: "Event Details", cat: "Event", arch: "meta", bind: "Event › date, venue", ctx: "event" },
  { key: "venue", label: "Venue & Map", cat: "Event", arch: "map", bind: "Event › venue", ctx: "event" },
  { key: "speakers", label: "Speaker Grid", cat: "People", arch: "grid", bind: "Event › people", ctx: "event", gridKind: "people" },
  { key: "hosts", label: "Hosts & Panelists", cat: "People", arch: "grid", bind: "Event › people", ctx: "event", gridKind: "people" },
  { key: "sponsors", label: "Sponsor Grid", cat: "Sponsors", arch: "grid", bind: "Event › sponsors", ctx: "event", gridKind: "sponsors" },
  { key: "agenda", label: "Agenda Timeline", cat: "Agenda", arch: "list", bind: "Event › sessions", ctx: "event", listKind: "agenda" },
  { key: "sessions", label: "Session List", cat: "Agenda", arch: "list", bind: "Event › sessions", ctx: "event", listKind: "agenda" },
  { key: "tickets", label: "Ticket List", cat: "Ticketing", arch: "grid", bind: "Event › tickets", ctx: "event", gridKind: "tickets" },
  { key: "selector", label: "Ticket Selector", cat: "Ticketing", arch: "grid", bind: "Event › tickets", ctx: "event", gridKind: "tickets" },
  { key: "promo", label: "Promo Code", cat: "Ticketing", arch: "form", bind: "Event › promos", ctx: "event", formKind: "promo" },
  { key: "seatmap", label: "Seat Map", cat: "Seating", arch: "map", bind: "Seating › layout", ctx: "event" },
  { key: "tablemap", label: "Table Map", cat: "Seating", arch: "map", bind: "Seating › tables", ctx: "event" },
  { key: "regform", label: "Registration Form", cat: "Registration", arch: "form", bind: "Form › runtime", ctx: "event", formKind: "reg" },
  { key: "summary", label: "Order Summary", cat: "Registration", arch: "form", bind: "Cart", ctx: "event", formKind: "summary" },
  { key: "regcta", label: "Registration CTA", cat: "Registration", arch: "cta", bind: "Event › lifecycle", ctx: "event" },
  { key: "qr", label: "Digital Ticket / QR", cat: "Registration", arch: "qr", bind: "QR › registration", ctx: "event" },
  { key: "hotelsearch", label: "Hotel Search", cat: "Booking", arch: "form", bind: "Accommodation › search", ctx: "hotel", formKind: "hotel" },
  { key: "rooms", label: "Room List", cat: "Booking", arch: "room", bind: "Accommodation › rooms", ctx: "hotel" },
  { key: "voting", label: "Voting / Ballot", cat: "Voting", arch: "poll", bind: "Voting › ballot", ctx: "voting" },
  { key: "poll", label: "Poll", cat: "Voting", arch: "poll", bind: "Voting › poll", ctx: "voting" },
  { key: "survey", label: "Survey Form", cat: "Survey", arch: "form", bind: "Form › survey", ctx: "survey", formKind: "survey" },
  { key: "qa", label: "Live Q&A", cat: "Interaction", arch: "list", bind: "Engagement › questions", ctx: "event", listKind: "qa" },
  { key: "social", label: "Social & Share", cat: "Utility", arch: "cta", bind: null, ctx: "all" },
];

export const PAGE_BY_KEY = Object.fromEntries(PAGE_WIDGETS.map((w) => [w.key, w])) as Record<string, PageWidgetDef>;

export const PAGE_CATS = [
  "All",
  "Layout",
  "Content",
  "Media",
  "Marketing",
  "Forms",
  "Event",
  "Ticketing",
  "Seating",
  "Registration",
  "People",
  "Agenda",
  "Booking",
  "Voting",
  "Survey",
  "Sponsors",
];

export const PAGE_CONTEXTS: [PageCtx | "generic", string][] = [
  ["generic", "Landing"],
  ["event", "Event"],
  ["hotel", "Hotel booking"],
  ["voting", "Voting"],
  ["survey", "Survey"],
];

export const PAGE_TEMPLATES: Record<string, { title: string; desc: string; ctx: PageCtx | "generic"; blocks: string[] }> = {
  recommended: { title: "Recommended", desc: "Hero, details, tickets, form, FAQ", ctx: "event", blocks: ["ehero", "about", "details", "tickets", "regform", "faq"] },
  conference: { title: "Conference", desc: "Speakers, agenda, tickets, registration", ctx: "event", blocks: ["ehero", "about", "speakers", "agenda", "tickets", "regform", "venue", "faq"] },
  gala: { title: "Gala", desc: "Tickets, seating, speakers", ctx: "event", blocks: ["ehero", "about", "tickets", "seatmap", "speakers", "regform", "venue"] },
  workshop: { title: "Workshop", desc: "Compact details + registration", ctx: "event", blocks: ["ehero", "details", "about", "speakers", "agenda", "regform"] },
  concert: { title: "Concert", desc: "Artists, tickets, seating", ctx: "event", blocks: ["ehero", "speakers", "tickets", "seatmap", "venue", "regform"] },
  landing: { title: "Landing", desc: "Generic marketing landing page", ctx: "generic", blocks: ["hero", "features", "stats", "cta", "faq"] },
};

export const DEFAULT_PAGE_BLOCKS: PageBlock[] = [
  { id: "b1", key: "ehero" },
  { id: "b2", key: "about" },
  { id: "b3", key: "tickets" },
  { id: "b4", key: "regform" },
  { id: "b5", key: "faq" },
];

export function parsePageSchema(raw: unknown): PageBlock[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  return raw
    .filter((b) => b && typeof b === "object" && typeof (b as PageBlock).key === "string")
    .map((b) => {
      const block = b as PageBlock;
      return {
        id: block.id || crypto.randomUUID(),
        key: block.key,
        hidden: !!block.hidden,
        heading: block.heading,
        text: block.text,
        formId: block.formId ?? null,
        cta: block.cta,
        showHeading: block.showHeading !== false,
        width: block.width === "full" ? "full" : "contained",
        visibleDesktop: block.visibleDesktop !== false,
        visibleTablet: block.visibleTablet !== false,
        visibleMobile: block.visibleMobile !== false,
      };
    });
}

export function widgetVisibleInContext(def: PageWidgetDef, ctx: string) {
  if (def.ctx === "all") return true;
  if (ctx === "generic" || ctx === "all") return false;
  return def.ctx === ctx;
}
