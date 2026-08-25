import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sendTemplatedEmail } from "@/lib/email";
import { audit, notify } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const campaign = await prisma.campaign.findFirst({
    where: { id, workspaceId: session.user.workspaceId },
    include: { segment: { include: { members: { include: { contact: true } } } } },
  });
  if (!campaign) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const recipients = campaign.segment
    ? campaign.segment.members.map((m) => m.contact)
    : await prisma.contact.findMany({
        where: { workspaceId: session.user.workspaceId, consent: "SUBSCRIBED" },
        take: 50,
      });

  for (const contact of recipients) {
    const html = (campaign.htmlBody || `<p>Hello {{first_name}}</p>`)
      .replaceAll("{{first_name}}", contact.name.split(" ")[0] ?? contact.name)
      .replaceAll("{{event}}", "your upcoming event")
      .replaceAll("{{ticket}}", "your ticket");
    await sendTemplatedEmail({
      workspaceId: session.user.workspaceId,
      toEmail: contact.email,
      toName: contact.name,
      subject: campaign.subject,
      html,
      campaignId: campaign.id,
    });
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: {
      status: "SENT",
      sentCount: recipients.length,
      openCount: 0,
      sentAt: new Date(),
    },
  });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: "Sent",
    resource: "Campaign",
    details: `${campaign.name} · ${recipients.length} recipients`,
  });
  await notify({
    workspaceId: session.user.workspaceId,
    title: "Campaign sent",
    text: `— ${campaign.name} · ${recipients.length} delivered`,
    kind: "campaign",
    href: "/marketing",
  });
  revalidatePath("/marketing");
  revalidatePath("/analytics");
  return NextResponse.json({ sent: recipients.length });
}
