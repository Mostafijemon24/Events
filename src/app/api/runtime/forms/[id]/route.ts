import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toRuntimeForm } from "@/lib/pages/load";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const form = await prisma.form.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
      status: "ACTIVE",
    },
    include: {
      fields: { orderBy: { sortOrder: "asc" } },
      event: {
        include: {
          ticketTypes: { where: { onSale: true }, orderBy: { sortOrder: "asc" } },
          agendaItems: { orderBy: { sortOrder: "asc" } },
        },
      },
    },
  });
  if (!form) return NextResponse.json({ error: "Form not found" }, { status: 404 });
  return NextResponse.json(toRuntimeForm(form, form.event, { live: true }));
}
