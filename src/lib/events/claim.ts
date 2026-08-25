import { prisma } from "@/lib/prisma";
import { dbFieldToCanvas, parsePublishedSchema } from "@/lib/forms/codec";
import { parseEventModules, seatingCells, tableCells } from "@/lib/events/modules";
import type { Prisma } from "@prisma/client";

export async function claimFromFormAnswers(eventId: string, formId: string | undefined, answers: Record<string, unknown>) {
  if (!formId) return;
  const form = await prisma.form.findUnique({
    where: { id: formId },
    include: { fields: { orderBy: { sortOrder: "asc" } } },
  });
  if (!form) return;
  const fields = parsePublishedSchema(form.publishedSchema)?.fields ?? form.fields.map(dbFieldToCanvas);
  const seat = fields.find((f) => f.type === "seat");
  const table = fields.find((f) => f.type === "table");
  const seatId = seat ? String(answers[seat.id] ?? "") : "";
  const tableId = table ? String(answers[table.id] ?? "") : "";
  if (!seatId && !tableId) return;

  await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) return;
    const modules = parseEventModules(event.modules);
    if (seatId) {
      const cell = seatingCells(modules).find((s) => s.id === seatId);
      if (!cell || cell.taken) throw new Error("That seat is no longer available");
      modules.seating = {
        rows: modules.seating?.rows ?? 0,
        seatsPerRow: modules.seating?.seatsPerRow ?? 0,
        taken: [...(modules.seating?.taken ?? []), seatId],
      };
    }
    if (tableId) {
      const cell = tableCells(modules).find((t) => t.id === tableId);
      if (!cell || cell.taken) throw new Error("That table is no longer available");
      modules.tables = {
        count: modules.tables?.count ?? 0,
        seatsPerTable: modules.tables?.seatsPerTable ?? 0,
        taken: [...(modules.tables?.taken ?? []), tableId],
      };
    }
    await tx.event.update({
      where: { id: eventId },
      data: { modules: modules as Prisma.InputJsonValue },
    });
  });
}
