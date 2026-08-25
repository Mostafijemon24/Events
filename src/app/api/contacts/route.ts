import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { initials, avatarColor } from "@/lib/format";
import { recomputeSegments } from "@/lib/segments";
import { audit } from "@/lib/audit";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const contact = await prisma.contact.create({
    data: {
      workspaceId: session.user.workspaceId,
      name: body.name,
      email: String(body.email).toLowerCase(),
      phone: body.phone,
      initials: initials(body.name),
      avatarColor: avatarColor(Date.now()),
      consent: "SUBSCRIBED",
    },
  });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Created",
    resource: "Contact",
    details: contact.email,
  });
  await recomputeSegments(session.user.workspaceId);
  return NextResponse.json(contact);
}
