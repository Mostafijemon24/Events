import { createHmac, timingSafeEqual } from "crypto";

export const QR_PREFIX = "eai1.";
export const QR_SIGNED_PREFIX = `${QR_PREFIX}r.`;

function qrSecret() {
  return process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "";
}

function macFor(registrationId: string, eventId: string) {
  const secret = qrSecret();
  if (!secret) throw new Error("AUTH_SECRET is required to sign check-in QR codes");
  return createHmac("sha256", secret).update(`reg:${registrationId}:${eventId}`).digest("hex").slice(0, 32);
}

export function encodeRegistrationQr(registrationId: string, eventId: string) {
  return `${QR_SIGNED_PREFIX}${registrationId}.${macFor(registrationId, eventId)}`;
}

export function encodeQrPayload(token: string) {
  if (token.startsWith(QR_PREFIX)) return token;
  return `${QR_PREFIX}${token}`;
}

function equalHex(a: string, b: string) {
  try {
    const left = Buffer.from(a, "hex");
    const right = Buffer.from(b, "hex");
    if (left.length !== right.length) return false;
    return timingSafeEqual(left, right);
  } catch {
    return false;
  }
}

export function verifySignedQr(registrationId: string, eventId: string, mac: string) {
  try {
    return equalHex(macFor(registrationId, eventId), mac.toLowerCase());
  } catch {
    return false;
  }
}

export type ParsedCheckIn = {
  token?: string;
  code?: string;
  signed?: { registrationId: string; mac: string };
};

export function parseCheckInInput(raw: string): ParsedCheckIn {
  const v = raw.trim();
  if (!v) return {};
  if (v.startsWith(QR_SIGNED_PREFIX)) {
    const rest = v.slice(QR_SIGNED_PREFIX.length);
    const lastDot = rest.lastIndexOf(".");
    if (lastDot <= 0) return { code: v };
    return { signed: { registrationId: rest.slice(0, lastDot), mac: rest.slice(lastDot + 1) } };
  }
  if (v.startsWith(QR_PREFIX)) return { token: v.slice(QR_PREFIX.length) };
  if (/^[a-f0-9]{48}$/i.test(v)) return { token: v };
  return { code: v };
}

export function confirmPath(slug: string, data: { code?: string; qrToken?: string }) {
  const q = new URLSearchParams();
  if (data.qrToken) q.set("token", data.qrToken);
  if (data.code) q.set("code", data.code);
  const qs = q.toString();
  return qs ? `/e/${slug}/confirm?${qs}` : `/e/${slug}/confirm`;
}
