import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { recomputeSegments } from "@/lib/segments";
import { audit } from "@/lib/audit";

const schema = z.object({
  name: z.string().min(1),
  criteria: z.string().optional(),
  rules: z.array(z.object({ field: z.string(), op: z.string(), value: z.string() })),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid segment" }, { status: 400 });
  const seg = await prisma.segment.create({
    data: {
      workspaceId: session.user.workspaceId,
      name: parsed.data.name,
      criteria: parsed.data.criteria || parsed.data.rules.map((r) => `${r.field} ${r.op} ${r.value}`).join(" AND "),
      rules: parsed.data.rules,
      live: true,
    },
  });
  await recomputeSegments(session.user.workspaceId);
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Created",
    resource: "Segment",
    details: seg.name,
  });
  return NextResponse.json(seg);
}
