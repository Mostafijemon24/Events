import { FIELD_BY_TYPE, FORM_TEMPLATES } from "./catalog";
import type { FormCanvasField, FormFieldKind, FormFieldOptions, FormLogic, FormWidth } from "./types";

function asObject(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw as Record<string, unknown>;
  return null;
}

export function parseFieldOptions(raw: unknown): FormFieldOptions {
  if (Array.isArray(raw)) return { choices: raw.map(String) };
  const obj = asObject(raw);
  if (!obj) return {};
  const logic = asObject(obj.logic);
  return {
    placeholder: typeof obj.placeholder === "string" ? obj.placeholder : undefined,
    width: obj.width === "half" || obj.width === "third" || obj.width === "full" ? obj.width : undefined,
    step: typeof obj.step === "number" ? obj.step : undefined,
    bind: typeof obj.bind === "string" ? obj.bind : undefined,
    kind: typeof obj.kind === "string" ? (obj.kind as FormFieldKind) : undefined,
    content: typeof obj.content === "string" ? obj.content : undefined,
    choices: Array.isArray(obj.choices) ? obj.choices.map(String) : undefined,
    logic: logic
      ? {
          fieldId: String(logic.fieldId ?? ""),
          op: logic.op === "is_not" ? "is_not" : "is",
          value: String(logic.value ?? ""),
          act: logic.act === "Hide" ? "Hide" : "Show",
        }
      : obj.logic === null
        ? null
        : undefined,
  };
}

export function dbFieldToCanvas(row: {
  id: string;
  type: string;
  label: string;
  required: boolean;
  options: unknown;
  sortOrder: number;
}): FormCanvasField {
  const meta = FIELD_BY_TYPE[row.type];
  const opts = parseFieldOptions(row.options);
  const kind = opts.kind ?? meta?.kind ?? (row.type === "select" ? "select" : "input");
  return {
    id: row.id,
    type: row.type === "select" ? "dropdown" : row.type,
    label: row.label,
    required: row.required,
    placeholder: opts.placeholder ?? meta?.placeholder ?? "",
    width: (opts.width as FormWidth) ?? "full",
    step: opts.step ?? 0,
    logic: (opts.logic as FormLogic | null) ?? null,
    bind: opts.bind ?? meta?.bind,
    choices: opts.choices ?? meta?.choices ?? [],
    kind,
    content: opts.content,
  };
}

export function canvasToDbField(field: FormCanvasField, index: number) {
  const type = field.type === "dropdown" ? "select" : field.type;
  const options: FormFieldOptions = {
    placeholder: field.placeholder,
    width: field.width,
    step: field.step,
    logic: field.logic,
    bind: field.bind,
    choices: field.choices.length ? field.choices : undefined,
    kind: field.kind,
    content: field.content,
  };
  return {
    type,
    label: field.label,
    required: field.required,
    options,
    sortOrder: index,
  };
}

export function newCanvasField(type: string, step: number): FormCanvasField {
  const meta = FIELD_BY_TYPE[type] ?? FIELD_BY_TYPE.text!;
  return {
    id: crypto.randomUUID(),
    type: meta.type,
    label: meta.label,
    required: false,
    placeholder: meta.placeholder ?? "",
    width: "full",
    step,
    logic: null,
    bind: meta.bind,
    choices: meta.choices ? [...meta.choices] : [],
    kind: meta.kind,
  };
}

export function parseSteps(raw: unknown, fallback: string[]): string[] {
  if (Array.isArray(raw) && raw.every((s) => typeof s === "string") && raw.length) return raw as string[];
  return fallback;
}

export function fieldVisible(field: FormCanvasField, values: Record<string, unknown>, all: FormCanvasField[]): boolean {
  if (!field.logic?.fieldId) return true;
  const source = all.find((f) => f.id === field.logic!.fieldId);
  const raw = values[field.logic.fieldId];
  const current = raw == null ? "" : String(raw);
  const match = field.logic.op === "is" ? current === field.logic.value : current !== field.logic.value;
  const show = field.logic.act === "Show" ? match : !match;
  return source ? show : true;
}

export function slugify(input: string) {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "form";
}

export type PublishedFormSchema = {
  version: number;
  steps: string[];
  fields: FormCanvasField[];
};

export function toPublishedSchema(version: number, steps: string[], fields: FormCanvasField[]): PublishedFormSchema {
  return { version, steps, fields };
}

export function parsePublishedSchema(raw: unknown): PublishedFormSchema | null {
  const obj = asObject(raw);
  if (!obj || !Array.isArray(obj.fields)) return null;
  const fields: FormCanvasField[] = [];
  for (const row of obj.fields) {
    const item = asObject(row);
    if (!item || typeof item.type !== "string") continue;
    if (typeof item.label === "string" && typeof item.placeholder === "string") {
      fields.push({
        id: String(item.id ?? crypto.randomUUID()),
        type: item.type === "select" ? "dropdown" : item.type,
        label: item.label,
        required: !!item.required,
        placeholder: item.placeholder,
        width: item.width === "half" || item.width === "third" ? item.width : "full",
        step: typeof item.step === "number" ? item.step : 0,
        logic: parseFieldOptions({ logic: item.logic }).logic ?? null,
        bind: typeof item.bind === "string" ? item.bind : undefined,
        choices: Array.isArray(item.choices) ? item.choices.map(String) : [],
        kind: (typeof item.kind === "string" ? item.kind : "input") as FormFieldKind,
        content: typeof item.content === "string" ? item.content : undefined,
      });
      continue;
    }
    fields.push(
      dbFieldToCanvas({
        id: String(item.id ?? crypto.randomUUID()),
        type: String(item.type),
        label: String(item.label ?? item.type),
        required: !!item.required,
        options: item.options ?? item,
        sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : fields.length,
      }),
    );
  }
  return {
    version: typeof obj.version === "number" ? obj.version : 1,
    steps: parseSteps(obj.steps, ["Form"]),
    fields,
  };
}

export function defaultRegistrationFields(): FormCanvasField[] {
  const fullName = newCanvasField("text", 0);
  fullName.label = "Full name";
  fullName.placeholder = "Jane Doe";
  fullName.required = true;
  const email = newCanvasField("email", 0);
  email.label = "Work email";
  email.required = true;
  const company = newCanvasField("text", 0);
  company.label = "Company";
  company.placeholder = "Acme Inc.";
  const ticket = newCanvasField("ticket", 1);
  ticket.label = "Ticket type";
  ticket.required = true;
  const diet = newCanvasField("dropdown", 1);
  diet.label = "VIP dietary preferences";
  diet.placeholder = "Select…";
  diet.logic = { fieldId: ticket.id, op: "is", value: "VIP", act: "Show" };
  const consent = newCanvasField("consent", 2);
  consent.label = "Marketing consent";
  consent.placeholder = "I agree to receive event updates";
  return [fullName, email, company, ticket, diet, consent];
}

export function fieldsFromTemplate(name?: string | null): { name: string; fields: FormCanvasField[] } | null {
  if (!name) return null;
  const t = FORM_TEMPLATES.find((x) => x.name === name);
  if (!t) return null;
  return {
    name: t.name,
    fields: t.fields.map((spec) => {
      const field = newCanvasField(spec.type, spec.step ?? 0);
      return {
        ...field,
        label: spec.label,
        required: !!spec.required,
        choices: spec.choices ? [...spec.choices] : field.choices,
      };
    }),
  };
}
