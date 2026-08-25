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
  theme?: "light" | "muted" | "dark";
  bg?: "surface" | "surface-2" | "primary-soft";
  radius?: number;
  padY?: number;
  align?: "left" | "center" | "right";
  shadow?: "none" | "subtle" | "medium";
  anchor?: string;
  cssClass?: string;
  includeNav?: boolean;
  life?: Record<string, boolean>;
};

export const PAGE_CAT_ICONS: Record<string, string> = {
  Layout: "M3 3h18v18H3zM3 9h18M9 21V9",
  Content: "M4 7V5h16v2M9 20h6M12 5v15",
  Media: "M3 3h18v18H3zM3 15l5-5 4 4 3-3 6 6",
  Marketing: "M3 11l19-9-9 19-2-8-8-2z",
  Forms: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  Event: "M8 2v4M16 2v4M3 10h18M3 4h18v18H3z",
  Ticketing: "M3 9a3 3 0 0 0 0 6v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2a3 3 0 0 0 0-6V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z",
  Registration: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6",
  Seating: "M4 18v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6M6 18v2M18 18v2",
  People: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  Agenda: "M8 2v4M16 2v4M3 10h18M3 4h18v18H3z",
  Booking: "M3 7h18v13H3zM3 7l2-4h14l2 4M8 11h8",
  Voting: "M9 12l2 2 4-4M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6z",
  Survey: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  Interaction: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  Sponsors: "M12 2 15 8l6 .5-4.5 4 1.5 6-6-3.5L6 18.5 7.5 12.5 3 8.5 9 8z",
  Utility: "M4 4h16v16H4z",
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
  { key: "roomselect", label: "Room Selector", cat: "Booking", arch: "room", bind: "Accommodation › rooms", ctx: "hotel" },
  { key: "bookingsummary", label: "Booking Summary", cat: "Booking", arch: "form", bind: "Booking › cart", ctx: "hotel", formKind: "summary" },
  { key: "amenities", label: "Amenities", cat: "Booking", arch: "list", bind: "Accommodation › amenities", ctx: "hotel", listKind: "feature" },
  { key: "candidates", label: "Candidate Grid", cat: "Voting", arch: "grid", bind: "Voting › candidates", ctx: "voting", gridKind: "people" },
  { key: "voting", label: "Voting / Ballot", cat: "Voting", arch: "poll", bind: "Voting › ballot", ctx: "voting" },
  { key: "poll", label: "Poll", cat: "Voting", arch: "poll", bind: "Voting › poll", ctx: "voting" },
  { key: "results", label: "Live Results", cat: "Voting", arch: "poll", bind: "Voting › results", ctx: "voting" },
  { key: "survey", label: "Survey Form", cat: "Survey", arch: "form", bind: "Form › survey", ctx: "survey", formKind: "survey" },
  { key: "rating", label: "Rating / NPS", cat: "Survey", arch: "poll", bind: "Survey › score", ctx: "survey" },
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
  recommended: { title: "Recommended", desc: "Balanced event starter", ctx: "event", blocks: ["ehero", "about", "details", "tickets", "regform", "faq"] },
  conference: { title: "Conference", desc: "Speakers · agenda · tickets", ctx: "event", blocks: ["ehero", "about", "speakers", "agenda", "tickets", "regform", "venue", "faq"] },
  gala: { title: "Gala", desc: "Seating · performers · tickets", ctx: "event", blocks: ["ehero", "about", "tickets", "seatmap", "speakers", "regform", "venue"] },
  workshop: { title: "Workshop", desc: "Instructor · schedule · signup", ctx: "event", blocks: ["ehero", "details", "about", "speakers", "agenda", "regform"] },
  concert: { title: "Concert", desc: "Lineup · seat map · venue", ctx: "event", blocks: ["ehero", "speakers", "tickets", "seatmap", "venue", "regform"] },
  landing: { title: "Landing page", desc: "Hero · features · pricing · lead form", ctx: "generic", blocks: ["hero", "features", "stats", "testimonial", "pricing", "leadform", "faq"] },
  hotel: { title: "Hotel booking", desc: "Rooms · dates · booking", ctx: "hotel", blocks: ["hero", "hotelsearch", "rooms", "amenities", "bookingsummary"] },
  voting: { title: "Voting event", desc: "Candidates · ballot · results", ctx: "voting", blocks: ["hero", "about", "candidates", "voting", "results"] },
  survey: { title: "Survey", desc: "Intro · questions · submit", ctx: "survey", blocks: ["hero", "about", "survey"] },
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
        ...block,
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
