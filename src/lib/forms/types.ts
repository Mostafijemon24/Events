export type FormWidth = "full" | "half" | "third";

export type FormLogic = {
  fieldId: string;
  op: "is" | "is_not";
  value: string;
  act: "Show" | "Hide";
};

export type FormFieldKind =
  | "input"
  | "area"
  | "select"
  | "check"
  | "radio"
  | "rating"
  | "file"
  | "business"
  | "heading"
  | "divider"
  | "paragraph"
  | "image"
  | "spacer";

export type FormFieldOptions = {
  placeholder?: string;
  width?: FormWidth;
  step?: number;
  logic?: FormLogic | null;
  bind?: string;
  choices?: string[];
  kind?: FormFieldKind;
  content?: string;
};

export type FormCanvasField = {
  id: string;
  type: string;
  label: string;
  required: boolean;
  placeholder: string;
  width: FormWidth;
  step: number;
  logic: FormLogic | null;
  bind?: string;
  choices: string[];
  kind: FormFieldKind;
  content?: string;
};

export const LAYOUT_TYPES = new Set(["heading", "divider", "paragraph", "image", "spacer"]);
export const BUSINESS_TYPES = new Set(["ticket", "seat", "table", "session", "payment"]);
export const INPUT_TYPES = new Set([
  "text",
  "email",
  "phone",
  "number",
  "url",
  "textarea",
  "dropdown",
  "select",
  "radio",
  "checkbox",
  "multiselect",
  "rating",
  "date",
  "time",
  "daterange",
  "address",
  "country",
  "file",
  "signature",
  "promo",
  "consent",
]);
