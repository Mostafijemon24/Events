import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";

const schema = z.object({
  name: z.string().min(1),
  subject: z.string().min(1),
  previewText: z.string().optional(),
  htmlBody: z.string().optional(),
  segmentId: z.string().optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid campaign" }, { status: 400 });
  const campaign = await prisma.campaign.create({
    data: {
      workspaceId: session.user.workspaceId,
      name: parsed.data.name,
      subject: parsed.data.subject,
      previewText: parsed.data.previewText,
      htmlBody: parsed.data.htmlBody,
      segmentId: parsed.data.segmentId || null,
      status: "DRAFT",
    },
  });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Created",
    resource: "Campaign",
    details: campaign.name,
  });
  return NextResponse.json(campaign);
}
