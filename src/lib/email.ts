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

/** The public origin used to build links inside emails. */
export function appOrigin() {
  return process.env.AUTH_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
}

/** Resolve the admin/organizer recipient for a workspace (OWNER, falling back to fromEmail). */
export async function workspaceAdminRecipient(workspaceId: string) {
  const owner = await prisma.membership.findFirst({
    where: { workspaceId, status: "ACTIVE", role: { key: "OWNER" } },
    include: { user: true },
    orderBy: { createdAt: "asc" },
  });
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId } });
  const email = (owner?.user?.email || ws?.fromEmail || process.env.EMAIL_FROM || "").trim();
  const name = owner?.user?.name || ws?.fromName || "Admin";
  return { email, name };
}

/** Shared responsive HTML shell so transactional emails look consistent. */
export function emailLayout(opts: { heading: string; bodyHtml: string; cta?: { label: string; url: string } }) {
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f1319">
    <div style="font-size:18px;font-weight:800;letter-spacing:-.3px;margin-bottom:16px">Events<span style="color:#e65c00"> AI</span></div>
    <div style="background:#ffffff;border:1px solid #e6e8ec;border-radius:14px;padding:24px">
      <h1 style="font-size:17px;margin:0 0 12px;font-weight:700">${opts.heading}</h1>
      <div style="font-size:14px;line-height:1.6;color:#39404a">${opts.bodyHtml}</div>
      ${opts.cta ? `<a href="${opts.cta.url}" style="display:inline-block;margin-top:18px;background:#e65c00;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 18px;border-radius:9px">${opts.cta.label}</a>` : ""}
    </div>
    <div style="font-size:11px;color:#8a909c;margin-top:14px">Events AI · automated message</div>
  </div>`;
}
