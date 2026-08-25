import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { recomputeSegments } from "@/lib/segments";
import { audit } from "@/lib/audit";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const contact = await prisma.contact.findFirst({ where: { id, workspaceId: session.user.workspaceId } });
  if (!contact) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updated = await prisma.contact.update({
    where: { id },
    data: {
      notes: body.notes ?? contact.notes,
      phone: body.phone ?? contact.phone,
      company: body.company ?? contact.company,
      title: body.title ?? contact.title,
    },
  });
  if (body.tag) {
    const tag = await prisma.tag.upsert({
      where: { workspaceId_name: { workspaceId: session.user.workspaceId, name: body.tag } },
      update: {},
      create: { workspaceId: session.user.workspaceId, name: body.tag },
    });
    await prisma.contactTag.upsert({
      where: { contactId_tagId: { contactId: id, tagId: tag.id } },
      update: {},
      create: { contactId: id, tagId: tag.id },
    });
    await recomputeSegments(session.user.workspaceId);
  }
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Updated",
    resource: "Contact",
    details: contact.email,
  });
  return NextResponse.json(updated);
}
