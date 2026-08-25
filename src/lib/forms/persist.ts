import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { canvasToDbField, dbFieldToCanvas, slugify } from "@/lib/forms/codec";
import type { FormCanvasField } from "@/lib/forms/types";
import type { Prisma } from "@prisma/client";

const fieldSchema = z.object({
  id: z.string().optional(),
  type: z.string(),
  label: z.string(),
  required: z.boolean().optional(),
  placeholder: z.string().optional(),
  width: z.enum(["full", "half", "third"]).optional(),
  step: z.number().int().min(0).optional(),
  logic: z
    .object({
      fieldId: z.string(),
      op: z.enum(["is", "is_not"]),
      value: z.string(),
      act: z.enum(["Show", "Hide"]),
    })
    .nullable()
    .optional(),
  bind: z.string().optional(),
  choices: z.array(z.string()).optional(),
  kind: z.string().optional(),
  content: z.string().optional(),
});

export const formPayloadSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  eventId: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).optional(),
  steps: z.array(z.string()).optional(),
  publish: z.boolean().optional(),
  fields: z.array(fieldSchema),
});

export function toCanvasFields(fields: z.infer<typeof fieldSchema>[]): FormCanvasField[] {
  return fields.map((f, i) => ({
    id: f.id ?? `tmp-${i}`,
    type: f.type,
    label: f.label,
    required: !!f.required,
    placeholder: f.placeholder ?? "",
    width: f.width ?? "full",
    step: f.step ?? 0,
    logic: f.logic ?? null,
    bind: f.bind,
    choices: f.choices ?? [],
    kind: (f.kind as FormCanvasField["kind"]) ?? "input",
    content: f.content,
  }));
}

export async function uniqueFormSlug(workspaceId: string, name: string, excludeId?: string) {
  const base = slugify(name);
  let slug = base;
  let n = 1;
  for (;;) {
    const existing = await prisma.form.findFirst({
      where: { workspaceId, slug, ...(excludeId ? { id: { not: excludeId } } : {}) },
    });
    if (!existing) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
}

export async function persistFormFields(formId: string, fields: FormCanvasField[]): Promise<FormCanvasField[]> {
  const existing = await prisma.formField.findMany({ where: { formId }, select: { id: true } });
  const existingIds = new Set(existing.map((row) => row.id));
  const keep = new Set(fields.map((f) => f.id).filter((id) => id && !id.startsWith("tmp-")));
  const stale = [...existingIds].filter((id) => !keep.has(id));
  if (stale.length) await prisma.formField.deleteMany({ where: { formId, id: { in: stale } } });
  if (!fields.length) return [];

  const out: FormCanvasField[] = [];
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i]!;
    const row = canvasToDbField(field, i);
    const data = {
      type: row.type,
      label: row.label,
      required: row.required,
      sortOrder: row.sortOrder,
      options: row.options as Prisma.InputJsonValue,
    };
    const reuse = existingIds.has(field.id) && !field.id.startsWith("tmp-");
    const saved = reuse
      ? await prisma.formField.update({ where: { id: field.id }, data })
      : await prisma.formField.create({
          data: {
            ...(field.id && !field.id.startsWith("tmp-") ? { id: field.id } : {}),
            formId,
            ...data,
          },
        });
    out.push(dbFieldToCanvas(saved));
  }
  return out;
}
