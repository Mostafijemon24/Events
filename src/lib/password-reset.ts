import { prisma } from "@/lib/prisma";
import { randomBytes, createHash } from "crypto";

// Reuses the NextAuth `VerificationToken` table so no schema migration is needed.
// Tokens are namespaced by an identifier prefix and stored hashed at rest.
const TTL_MS = 60 * 60 * 1000; // 1 hour
const PREFIX = "pwreset:";

function hashToken(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}

/** Create a single-use reset token for an email and return the raw token (for the link). */
export async function createPasswordResetToken(email: string) {
  const identifier = PREFIX + email.toLowerCase();
  await prisma.verificationToken.deleteMany({ where: { identifier } });
  const raw = randomBytes(32).toString("hex");
  await prisma.verificationToken.create({
    data: {
      identifier,
      token: hashToken(raw),
      expires: new Date(Date.now() + TTL_MS),
    },
  });
  return raw;
}

/** Validate a raw token. Returns the associated email, or null if invalid/expired. */
export async function consumePasswordResetToken(raw: string) {
  const token = hashToken(raw);
  const row = await prisma.verificationToken.findUnique({ where: { token } });
  if (!row || !row.identifier.startsWith(PREFIX)) return null;
  if (row.expires.getTime() < Date.now()) {
    await prisma.verificationToken.deleteMany({ where: { token } });
    return null;
  }
  return { email: row.identifier.slice(PREFIX.length) };
}

/** Remove any outstanding reset tokens for an email (after a successful reset). */
export async function clearPasswordResetTokens(email: string) {
  await prisma.verificationToken.deleteMany({ where: { identifier: PREFIX + email.toLowerCase() } });
}
