import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createPasswordResetToken } from "@/lib/password-reset";
import { sendTemplatedEmail, emailLayout, appOrigin } from "@/lib/email";

const schema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  // Always respond the same way to avoid revealing which emails exist.
  const generic = NextResponse.json({ ok: true });
  if (!parsed.success) return generic;

  const email = parsed.data.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return generic;

  const membership = await prisma.membership.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  if (!membership) return generic;

  const token = await createPasswordResetToken(email);
  const link = `${appOrigin()}/reset-password?token=${token}`;

  await sendTemplatedEmail({
    workspaceId: membership.workspaceId,
    toEmail: email,
    toName: user.name ?? undefined,
    subject: "Reset your Events AI password",
    html: emailLayout({
      heading: "Reset your password",
      bodyHtml: `<p>Hi ${user.name ?? "there"},</p><p>We received a request to reset your Events AI password. This link is valid for one hour. If you didn't ask for this, you can safely ignore this email.</p>`,
      cta: { label: "Set a new password", url: link },
    }),
  });

  return generic;
}
