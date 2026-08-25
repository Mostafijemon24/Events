import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const page = await prisma.industryPage.findFirst({
    where: { id, workspaceId: session.user.workspaceId },
  });
  if (!page) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updated = await prisma.industryPage.update({
    where: { id },
    data: {
      content: body.content ?? page.content,
      heroImageUrl: body.heroImageUrl === undefined ? page.heroImageUrl : body.heroImageUrl,
    },
  });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Updated",
    resource: "IndustryPage",
    details: page.label,
  });
  return NextResponse.json(updated);
}
