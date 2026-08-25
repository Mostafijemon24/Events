import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { AutomationTrigger } from "@prisma/client";

const schema = z.object({
  name: z.string().min(1),
  trigger: z.enum(["REGISTRATION", "CHECKED_IN", "NO_SHOW", "EVENT_ENDS", "PAYMENT_RECEIVED", "PAYMENT_FAILED"]),
  steps: z.array(z.object({ kind: z.string(), title: z.string(), config: z.any().optional() })),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid automation" }, { status: 400 });
  const auto = await prisma.automation.create({
    data: {
      workspaceId: session.user.workspaceId,
      name: parsed.data.name,
      trigger: parsed.data.trigger as AutomationTrigger,
      status: "ACTIVE",
      steps: {
        create: parsed.data.steps.map((s, i) => ({
          kind: s.kind,
          title: s.title,
          config: s.config ?? {},
          sortOrder: i,
        })),
      },
    },
  });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Created",
    resource: "Automation",
    details: auto.name,
  });
  return NextResponse.json(auto);
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = z.object({ id: z.string(), status: z.enum(["DRAFT", "ACTIVE", "PAUSED"]) }).safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid automation" }, { status: 400 });
  const auto = await prisma.automation.findFirst({
    where: { id: parsed.data.id, workspaceId: session.user.workspaceId },
  });
  if (!auto) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.automation.update({ where: { id: auto.id }, data: { status: parsed.data.status } });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Updated",
    resource: "Automation",
    details: `${auto.name} → ${parsed.data.status}`,
  });
  return NextResponse.json({ ok: true });
}
