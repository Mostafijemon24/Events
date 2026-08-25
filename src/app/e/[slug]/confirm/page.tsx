import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { fulfillPaidStripeSession } from "@/lib/checkout";
import { encodeRegistrationQr, parseCheckInInput } from "@/lib/qr";
import { hashToken } from "@/lib/tokens";

export default async function ConfirmPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ code?: string; token?: string; session_id?: string }>;
}) {
  const { slug } = await params;
  const { code, token, session_id } = await searchParams;
  const event = await prisma.event.findFirst({ where: { slug } });
  if (!event) notFound();

  const qrToken = token?.trim() || "";
  let reg = qrToken
    ? await prisma.registration.findUnique({
        where: { qrTokenHash: hashToken(parseCheckInInput(qrToken).token || qrToken) },
        include: { ticketType: true, contact: true },
      })
    : code
      ? await prisma.registration.findUnique({ where: { code }, include: { ticketType: true, contact: true } })
      : null;

  if (!reg && session_id) {
    const fulfilled = await fulfillPaidStripeSession(session_id);
    if (fulfilled) {
      reg = await prisma.registration.findUnique({
        where: { id: fulfilled.id },
        include: { ticketType: true, contact: true },
      });
    }
  }

  if (!reg || reg.eventId !== event.id) notFound();

  let payload: string;
  try {
    payload = encodeRegistrationQr(reg.id, event.id);
  } catch {
    payload = reg.code;
  }

  const qr = await QRCode.toDataURL(payload, { margin: 1, width: 180 });
  return (
    <div style={{ maxWidth: 520, margin: "0 auto", padding: "48px 24px" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 60, height: 60, borderRadius: "50%", background: "var(--success-soft)", color: "var(--success)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28 }}>✓</div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>Registration confirmed</div>
        <div style={{ fontSize: 13, color: "var(--text-2)", marginTop: 6 }}>A confirmation has been emailed to {reg.contact.email}.</div>
      </div>
      <div className="card" style={{ overflow: "hidden", marginTop: 24 }}>
        <div style={{ padding: "18px 20px", background: event.banner || "linear-gradient(135deg,#6e6af0,#4b47c4)", color: "#fff" }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{event.name}</div>
          <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>{reg.ticketType.name}</div>
        </div>
        <div style={{ padding: 22, display: "flex", flexDirection: "column", alignItems: "center", borderBottom: "1px dashed var(--border)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="Check-in QR" width={180} height={180} />
          <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 10 }}>Registration ID <b className="mono">{reg.code}</b></div>
          <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
            The QR is signed for this event. Staff can also look up the registration ID if the camera is unavailable.
          </div>
        </div>
        <div style={{ padding: 16, background: "var(--info-soft)", color: "var(--info)", fontSize: 11.5 }}>
          Check-in is recorded only after staff or kiosk verification. Having a QR is not attendance.
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <Link href={`/e/${slug}`} className="btn-primary" style={{ flex: 1, justifyContent: "center" }}>Back to event</Link>
      </div>
    </div>
  );
}
