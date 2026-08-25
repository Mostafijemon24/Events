import { prisma } from "@/lib/prisma";
import { sendTemplatedEmail } from "@/lib/email";
import type { AutomationTrigger } from "@prisma/client";

export async function runAutomations(
  workspaceId: string,
  trigger: AutomationTrigger,
  ctx: { registrationId?: string; contactId?: string },
) {
  const autos = await prisma.automation.findMany({
    where: { workspaceId, trigger, status: "ACTIVE" },
    include: { steps: { orderBy: { sortOrder: "asc" } } },
  });

  for (const auto of autos) {
    const run = await prisma.automationRun.create({
      data: {
        automationId: auto.id,
        contactId: ctx.contactId,
        registrationId: ctx.registrationId,
        status: "running",
      },
    });

    const contact = ctx.contactId
      ? await prisma.contact.findUnique({ where: { id: ctx.contactId } })
      : null;

    for (const step of auto.steps) {
      if (step.kind === "email" && contact) {
        const cfg = step.config as { subject?: string; body?: string };
        await sendTemplatedEmail({
          workspaceId,
          toEmail: contact.email,
          toName: contact.name,
          subject: cfg.subject ?? step.title,
          html: cfg.body ?? `<p>${step.title}</p>`,
        });
      }
    }

    await prisma.automation.update({
      where: { id: auto.id },
      data: { enrolled: { increment: 1 } },
    });
    await prisma.automationRun.update({
      where: { id: run.id },
      data: { status: "completed", completedAt: new Date() },
    });
  }
}
