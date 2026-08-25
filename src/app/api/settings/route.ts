import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";

const schema = z.object({
  name: z.string().min(2).optional(),
  timezone: z.string().optional(),
  currency: z.string().optional(),
  billingAddress: z.string().optional(),
  fromName: z.string().optional(),
  fromEmail: z.string().email().optional(),
  replyTo: z.string().email().optional(),
  integrationId: z.string().optional(),
  connected: z.boolean().optional(),
  prefId: z.string().optional(),
  prefField: z.enum(["email", "push", "inApp"]).optional(),
  prefValue: z.boolean().optional(),
  securityId: z.string().optional(),
  securityEnabled: z.boolean().optional(),
  methodId: z.string().optional(),
  methodEnabled: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
  const d = parsed.data;
  const wsId = session.user.workspaceId;

  if (d.name || d.timezone || d.currency || d.billingAddress || d.fromName || d.fromEmail || d.replyTo) {
    await prisma.workspace.update({
      where: { id: wsId },
      data: {
        name: d.name,
        timezone: d.timezone,
        currency: d.currency,
        billingAddress: d.billingAddress,
        fromName: d.fromName,
        fromEmail: d.fromEmail,
        replyTo: d.replyTo,
      },
    });
  }
  if (d.integrationId && typeof d.connected === "boolean") {
    await prisma.integration.update({ where: { id: d.integrationId }, data: { connected: d.connected } });
  }
  if (d.prefId && d.prefField && typeof d.prefValue === "boolean") {
    await prisma.notificationPref.update({ where: { id: d.prefId }, data: { [d.prefField]: d.prefValue } });
  }
  if (d.securityId && typeof d.securityEnabled === "boolean") {
    await prisma.securitySetting.update({ where: { id: d.securityId }, data: { enabled: d.securityEnabled } });
  }
  if (d.methodId && typeof d.methodEnabled === "boolean") {
    await prisma.paymentMethodSetting.update({ where: { id: d.methodId }, data: { enabled: d.methodEnabled } });
  }

  await audit({
    workspaceId: wsId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Updated",
    resource: "Settings",
    details: "Workspace settings",
  });
  return NextResponse.json({ ok: true });
}
