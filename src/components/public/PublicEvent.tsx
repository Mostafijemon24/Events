"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Chip } from "@/components/ui";
import { eventStatusChip, prettyEnum } from "@/lib/status";
import { Icons } from "@/components/icons";

type Ticket = { id: string; name: string; desc: string; group: string; priceLabel: string; priceCents: number; remain: number; onSale: boolean; badge: string | null };

export function PublicEvent({
  event,
}: {
  event: {
    id: string;
    slug: string;
    name: string;
    tagline: string;
    description: string;
    venue: string;
    city: string;
    status: string;
    banner: string;
    startsAt: string;
    timezone: string;
    tickets: Ticket[];
    speakers: { id: string; name: string; role: string; initials: string; color: string }[];
    agenda: { id: string; startsAt: string; duration: string; title: string; who: string; type: string; typeColor: string }[];
    sponsors: { id: string; tier: string; name: string }[];
    faqs: { id: string; question: string; answer: string }[];
  };
}) {
  const [tab, setTab] = useState("Tickets");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [faq, setFaq] = useState<string | null>(null);
  const [promo, setPromo] = useState("");
  const [promoNote, setPromoNote] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const cart = event.tickets.filter((t) => (qty[t.id] || 0) > 0);
  const subtotal = cart.reduce((s, t) => s + t.priceCents * (qty[t.id] || 0), 0);
  const groups = useMemo(() => {
    const g: Record<string, Ticket[]> = {};
    for (const t of event.tickets) (g[t.group] ??= []).push(t);
    return Object.entries(g);
  }, [event.tickets]);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <div style={{ position: "relative", height: 270, background: event.banner, overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(135deg,rgba(255,255,255,.06) 0 2px,transparent 2px 22px)" }} />
        <div style={{ position: "relative", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "28px 32px", maxWidth: 1160, margin: "0 auto" }}>
          <span style={{ alignSelf: "flex-start" }}><Chip tone={eventStatusChip(event.status)}>{prettyEnum(event.status)}</Chip></span>
          <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: "-1px", color: "#fff", marginTop: 12 }}>{event.name}</div>
          <div style={{ fontSize: 15, color: "rgba(255,255,255,.85)", marginTop: 6, maxWidth: 620 }}>{event.tagline}</div>
        </div>
      </div>
      <div style={{ maxWidth: 1160, margin: "0 auto", padding: "0 32px 60px", display: "grid", gridTemplateColumns: "1fr 360px", gap: 32 }}>
        <div>
          <div style={{ display: "flex", gap: 22, borderBottom: "1px solid var(--border)", marginTop: 22, position: "sticky", top: 0, background: "var(--bg)", zIndex: 8 }}>
            {["Tickets", "Speakers", "Agenda", "Venue", "Sponsors", "FAQ"].map((t) => (
              <div key={t} onClick={() => setTab(t)} style={{ padding: "12px 0", cursor: "pointer", fontWeight: 600, fontSize: 13, color: tab === t ? "var(--text)" : "var(--text-3)", borderBottom: tab === t ? "2px solid var(--primary)" : "2px solid transparent" }}>{t}</div>
            ))}
          </div>
          <div style={{ padding: "24px 0 8px" }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>About this event</div>
            {event.description.split("\n").map((p) => <p key={p.slice(0, 40)} style={{ fontSize: 13.5, lineHeight: 1.65, color: "var(--text-2)" }}>{p}</p>)}
          </div>
          {tab === "Tickets" && groups.map(([g, tickets]) => (
            <div key={g} style={{ marginBottom: 22 }}>
              <div style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".04em", color: "var(--text-3)", marginBottom: 11 }}>{g}</div>
              {tickets.map((t) => (
                <div key={t.id} className="card" style={{ padding: 16, marginBottom: 11 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
                    <div>
                      <div style={{ fontSize: 14.5, fontWeight: 700 }}>{t.name}</div>
                      <div style={{ marginTop: 9, fontSize: 16, fontWeight: 800 }}>{t.priceLabel}</div>
                    </div>
                    {t.onSale && t.remain > 0 ? (
                      qty[t.id] ? (
                        <div style={{ display: "flex", alignItems: "center", border: "1px solid var(--primary)", borderRadius: 9, height: 36 }}>
                          <button type="button" onClick={() => setQty((q) => ({ ...q, [t.id]: Math.max(0, (q[t.id] || 0) - 1) }))} style={{ width: 34, border: "none", background: "none", color: "var(--primary)", fontSize: 17 }}>−</button>
                          <span className="mono" style={{ minWidth: 26, textAlign: "center", fontWeight: 700 }}>{qty[t.id]}</span>
                          <button type="button" onClick={() => setQty((q) => ({ ...q, [t.id]: Math.min(t.remain, (q[t.id] || 0) + 1) }))} style={{ width: 34, border: "none", background: "none", color: "var(--primary)", fontSize: 17 }}>+</button>
                        </div>
                      ) : (
                        <button type="button" className="btn-primary" onClick={() => setQty((q) => ({ ...q, [t.id]: 1 }))}>{Icons.plus({ size: 15 })} Add</button>
                      )
                    ) : (
                      <span className="chip" style={{ background: "var(--surface-3)" }}>Unavailable</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
          {tab === "Speakers" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {event.speakers.map((s) => (
                <div key={s.id} className="card" style={{ padding: 14, display: "flex", gap: 13, alignItems: "center" }}>
                  <span style={{ width: 46, height: 46, borderRadius: "50%", background: s.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{s.initials}</span>
                  <div><div style={{ fontWeight: 700 }}>{s.name}</div><div style={{ fontSize: 12, color: "var(--text-3)" }}>{s.role}</div></div>
                </div>
              ))}
            </div>
          )}
          {tab === "Agenda" && event.agenda.map((s) => (
            <div key={s.id} style={{ display: "flex", gap: 16, padding: "13px 0", borderBottom: "1px solid var(--border)" }}>
              <div className="mono" style={{ width: 78, textAlign: "right" }}><b>{s.startsAt}</b></div>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{s.title}</div><div style={{ fontSize: 11.5, color: "var(--text-3)" }}>{s.who}</div></div>
            </div>
          ))}
          {tab === "Venue" && <div className="card" style={{ padding: 18 }}><div style={{ fontWeight: 700 }}>{event.venue}</div><div style={{ color: "var(--text-2)" }}>{event.city}</div></div>}
          {tab === "Sponsors" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {event.sponsors.map((s) => <div key={s.id} className="card" style={{ minWidth: 130, height: 56, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{s.name}</div>)}
            </div>
          )}
          {tab === "FAQ" && event.faqs.map((f) => (
            <div key={f.id} className="card" style={{ marginBottom: 10 }}>
              <div onClick={() => setFaq(faq === f.id ? null : f.id)} style={{ padding: 14, cursor: "pointer", fontWeight: 600 }}>{f.question}</div>
              {faq === f.id && <div style={{ padding: "0 14px 14px", fontSize: 12.5, color: "var(--text-2)" }}>{f.answer}</div>}
            </div>
          ))}
        </div>
        <div className="card" style={{ position: "sticky", top: 22, marginTop: 22, overflow: "hidden", height: "fit-content" }}>
          <div style={{ padding: 16, borderBottom: "1px solid var(--border)" }}><div style={{ fontWeight: 700 }}>Your order</div></div>
          <div style={{ padding: 16 }}>
            {cart.length === 0 && <div style={{ textAlign: "center", color: "var(--text-3)", padding: 20, fontSize: 12.5 }}>Select a ticket to start your registration.</div>}
            {cart.map((t) => (
              <div key={t.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 8 }}>
                <span>{qty[t.id]} × {t.name}</span><span className="mono">{t.priceLabel}</span>
              </div>
            ))}
            {cart.length > 0 && (
              <>
                <div style={{ display: "flex", gap: 8, margin: "14px 0" }}>
                  <input className="field" style={{ height: 36 }} placeholder="Promo code" value={promo} onChange={(e) => setPromo(e.target.value)} />
                  <button type="button" className="btn-ghost" onClick={() => setPromoNote(promo.trim() ? "Promo will be verified at checkout." : "Enter a code first.")}>Apply</button>
                </div>
                {promoNote && <div style={{ fontSize: 11.5, color: "var(--text-3)", marginBottom: 8 }}>{promoNote}</div>}
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 18 }}>
                  <span>Subtotal</span><span>${(subtotal / 100).toFixed(0)}</span>
                </div>
                <div style={{ fontSize: 11, color: "var(--text-3)", margin: "6px 0 12px" }}>Platform fee and any promo discount are calculated on the server at checkout.</div>
                <label className="label">Name</label>
                <input className="field" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your name" />
                <label className="label" style={{ marginTop: 10 }}>Email</label>
                <input className="field" type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} placeholder="you@company.com" />
                {error && <div style={{ color: "var(--error)", fontSize: 12, marginTop: 8 }}>{error}</div>}
                <button
                  type="button"
                  className="btn-primary-full"
                  style={{ marginTop: 14 }}
                  disabled={busy}
                  onClick={async () => {
                    if (!guestName.trim() || !guestEmail.trim()) {
                      setError("Name and email are required.");
                      return;
                    }
                    setBusy(true);
                    setError("");
                    const res = await fetch("/api/checkout", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        eventId: event.id,
                        items: cart.map((t) => ({ ticketTypeId: t.id, quantity: qty[t.id] })),
                        email: guestEmail,
                        name: guestName,
                        promoCode: promo,
                      }),
                    });
                    const data = await res.json();
                    setBusy(false);
                    if (!res.ok) {
                      setError(data.error || "Checkout failed");
                      return;
                    }
                    if (data.url) window.location.assign(data.url);
                    else {
                      const q = new URLSearchParams();
                      if (data.qrToken) q.set("token", data.qrToken);
                      if (data.code) q.set("code", data.code);
                      router.push(`/e/${event.slug}/confirm?${q.toString()}`);
                    }
                  }}
                >
                  {busy ? "Working…" : "Register now"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
