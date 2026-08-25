import { Resend } from "resend";
import { prisma } from "@/lib/prisma";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendTemplatedEmail(opts: {
  workspaceId: string;
  toEmail: string;
  toName?: string;
  subject: string;
  html: string;
  campaignId?: string;
}) {
  let status: "QUEUED" | "SENT" | "FAILED" = "QUEUED";
  let providerId: string | undefined;
  try {
    if (resend) {
      const from = process.env.EMAIL_FROM || "Events AI <events@nexus.com>";
      const r = await resend.emails.send({
        from,
        to: opts.toEmail,
        subject: opts.subject,
        html: opts.html,
      });
      providerId = r.data?.id;
      status = "SENT";
    } else {
      console.info("[email:queued]", { to: opts.toEmail, subject: opts.subject });
    }
  } catch (err) {
    status = "FAILED";
    console.error("[email]", err);
  }

  await prisma.emailMessage.create({
    data: {
      workspaceId: opts.workspaceId,
      campaignId: opts.campaignId,
      toEmail: opts.toEmail,
      toName: opts.toName,
      subject: opts.subject,
      htmlBody: opts.html,
      status,
      providerId,
    },
  });
}
