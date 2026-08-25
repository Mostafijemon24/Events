import type { FormFieldKind } from "./types";

export type FieldCat = "Basic" | "Choice" | "Date & location" | "Business" | "Layout";

export type FieldMeta = {
  type: string;
  label: string;
  cat: FieldCat;
  icon: string | string[];
  placeholder?: string;
  kind: FormFieldKind;
  bind?: string;
  choices?: string[];
};

const m = (
  type: string,
  label: string,
  cat: FieldCat,
  icon: string | string[],
  extra: Partial<FieldMeta> = {},
): FieldMeta => ({ type, label, cat, icon, kind: extra.kind ?? "input", ...extra });

export const FIELD_CATALOG: FieldMeta[] = [
  m("text", "Text", "Basic", "M4 7V5h16v2M9 20h6M12 5v15", { placeholder: "Short answer" }),
  m("textarea", "Paragraph", "Basic", ["M4 5h16v14H4z", "M8 9h8M8 13h6"], { placeholder: "Longer answer", kind: "area" }),
  m("email", "Email", "Basic", ["M2 5h20v14H2z", "m2 7 10 6 10-6"], { placeholder: "you@company.com" }),
  m("phone", "Phone", "Basic", "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.6A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.8 3.5a2 2 0 0 1-.5 1.9L8 10.3a16 16 0 0 0 6 6l1.2-1.4a2 2 0 0 1 1.9-.5l3.5.8a2 2 0 0 1 1.7 2z", { placeholder: "+1 (555) 000-0000" }),
  m("number", "Number", "Basic", "M4 9h16M4 15h16M10 3 8 21M16 3l-2 18", { placeholder: "0" }),
  m("url", "Website", "Basic", ["M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1", "M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"], { placeholder: "https://" }),
  m("dropdown", "Dropdown", "Choice", "m6 9 6 6 6-6", { placeholder: "Select…", kind: "select", choices: ["Option A", "Option B"] }),
  m("radio", "Radio", "Choice", "M12 12h.01", { placeholder: "Choose one", kind: "radio", choices: ["Yes", "No"] }),
  m("checkbox", "Checkbox", "Choice", "m9 11 3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11", { placeholder: "Toggle option", kind: "check" }),
  m("multiselect", "Multi-select", "Choice", ["M9 11l3 3L22 4", "M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"], { placeholder: "Select several", kind: "select", choices: ["Option A", "Option B"] }),
  m("rating", "Star rating", "Choice", "M12 2l3 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.9 21l1.2-6.8-5-4.9 6.9-1z", { kind: "rating" }),
  m("date", "Date", "Date & location", ["M3 4h18v18H3z", "M16 2v4M8 2v4M3 10h18"], { placeholder: "MM / DD / YYYY" }),
  m("time", "Time", "Date & location", ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 7v5l3 2"], { placeholder: "--:--" }),
  m("daterange", "Date range", "Date & location", ["M3 4h18v18H3z", "M16 2v4M8 2v4M3 10h18", "M8 15h8"], { placeholder: "Start → end" }),
  m("address", "Address", "Date & location", "M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0z", { placeholder: "Street, city, country" }),
  m("country", "Country", "Date & location", ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M2 12h20"], { placeholder: "Select country", kind: "select", choices: ["United States", "Canada", "United Kingdom"] }),
  m("file", "File upload", "Date & location", "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6", { placeholder: "Drop a file", kind: "file" }),
  m("signature", "Signature", "Date & location", "M3 17s3-6 6-6 3 3 6 3 6-6 6-6", { placeholder: "Sign here", kind: "file" }),
  m("ticket", "Ticket selector", "Business", "M3 9a3 3 0 0 0 0 6v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2a3 3 0 0 0 0-6V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z", { kind: "business", bind: "Event tickets" }),
  m("seat", "Seat selector", "Business", ["M4 18v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6", "M6 18v2M18 18v2"], { kind: "business", bind: "Event seating" }),
  m("table", "Table reservation", "Business", ["M3 10h18", "M5 10V6h14v4", "M7 10v10M17 10v10"], { kind: "business", bind: "Event tables" }),
  m("session", "Session selector", "Business", ["M3 4h18v18H3z", "M3 10h18M8 2v4"], { kind: "business", bind: "Event sessions" }),
  m("promo", "Promo code", "Business", ["M20.6 13.4 12 22l-9-9V4h9z", "M7 7h.01"], { placeholder: "Enter code" }),
  m("payment", "Payment summary", "Business", ["M2 5h20v14H2z", "M2 10h20"], { kind: "business", bind: "Payment engine" }),
  m("consent", "Consent", "Business", "M9 12l2 2 4-4M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6z", { placeholder: "I agree to the terms", kind: "check" }),
  m("heading", "Heading", "Layout", "M4 7V5h16v2M9 20h6M12 5v15", { kind: "heading" }),
  m("paragraph", "Rich text", "Layout", ["M4 5h16v14H4z", "M8 9h8"], { kind: "paragraph", placeholder: "Supporting copy" }),
  m("divider", "Divider", "Layout", "M3 12h18", { kind: "divider" }),
  m("spacer", "Spacer", "Layout", "M12 5v14", { kind: "spacer" }),
  m("image", "Image", "Layout", ["M3 3h18v18H3z", "M3 15l5-5 4 4 3-3 6 6"], { kind: "image" }),
];

export const FIELD_CATS: Array<FieldCat | "All"> = ["All", "Basic", "Choice", "Date & location", "Business", "Layout"];

export const FIELD_BY_TYPE = Object.fromEntries(FIELD_CATALOG.map((f) => [f.type, f])) as Record<string, FieldMeta>;

export const DEFAULT_FORM_STEPS = ["Attendee details", "Tickets & extras", "Confirmation"];

export type FormTemplateField = { type: string; label: string; required?: boolean; step?: number; choices?: string[] };

export const FORM_TEMPLATES: { name: string; desc: string; fields: FormTemplateField[] }[] = [
  {
    name: "Conference Registration",
    desc: "Full attendee capture + ticket",
    fields: [
      { type: "text", label: "Full name", required: true, step: 0 },
      { type: "email", label: "Work email", required: true, step: 0 },
      { type: "text", label: "Company", step: 0 },
      { type: "ticket", label: "Ticket", required: true, step: 1 },
      { type: "consent", label: "I agree to the terms", required: true, step: 2 },
    ],
  },
  {
    name: "Simple RSVP",
    desc: "Name, email, guest count",
    fields: [
      { type: "text", label: "Full name", required: true },
      { type: "email", label: "Email", required: true },
      { type: "number", label: "Guest count" },
    ],
  },
  {
    name: "Webinar Signup",
    desc: "Lead capture for virtual events",
    fields: [
      { type: "text", label: "Full name", required: true },
      { type: "email", label: "Work email", required: true },
      { type: "text", label: "Company" },
      { type: "consent", label: "Send me event updates" },
    ],
  },
  {
    name: "Workshop Application",
    desc: "Screening questions + consent",
    fields: [
      { type: "text", label: "Full name", required: true, step: 0 },
      { type: "email", label: "Email", required: true, step: 0 },
      { type: "textarea", label: "Why this workshop?", step: 1 },
      { type: "dropdown", label: "Experience level", step: 1, choices: ["Beginner", "Intermediate", "Advanced"] },
      { type: "consent", label: "I agree to the terms", required: true, step: 2 },
    ],
  },
  {
    name: "VIP / Guest List",
    desc: "Invite-only with access code",
    fields: [
      { type: "text", label: "Full name", required: true },
      { type: "email", label: "Email", required: true },
      { type: "promo", label: "Invite code", required: true },
      { type: "consent", label: "I agree to the terms", required: true },
    ],
  },
  {
    name: "Post-event Feedback",
    desc: "NPS + rating + comments",
    fields: [
      { type: "rating", label: "Overall rating", required: true },
      { type: "textarea", label: "What should we improve?" },
      { type: "email", label: "Email (optional)" },
    ],
  },
];
