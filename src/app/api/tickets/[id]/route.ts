import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const ticket = await prisma.ticketType.findFirst({
    where: { id, event: { workspaceId: session.user.workspaceId } },
  });
  if (!ticket) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updated = await prisma.ticketType.update({
    where: { id },
    data: {
      onSale: typeof body.onSale === "boolean" ? body.onSale : ticket.onSale,
      capacity: typeof body.capacity === "number" ? body.capacity : ticket.capacity,
      priceCents: typeof body.priceCents === "number" ? body.priceCents : ticket.priceCents,
    },
  });
  return NextResponse.json(updated);
}
