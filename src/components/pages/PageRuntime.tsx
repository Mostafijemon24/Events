"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { FormRuntime, type RuntimeForm } from "@/components/forms/FormRuntime";
import { EmptyState } from "@/components/ui";
import { Pico } from "@/components/ui/Pico";
import { PAGE_BY_KEY, type PageBlock } from "@/lib/pages/catalog";
import { fmtDateLong } from "@/lib/format";
import { Chip } from "@/components/ui";
import { eventStatusChip, prettyEnum } from "@/lib/status";
import type { EventModules, EventRoom, PollOption, SeatCell } from "@/lib/events/modules";

export type PageEventData = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  venue: string;
  city: string;
  status: string;
  banner: string;
  accent: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  tickets: { id: string; name: string; desc: string; group: string; priceLabel: string; priceCents: number; remain: number; onSale: boolean; badge: string | null }[];
  speakers: { id: string; name: string; role: string; initials: string; color: string }[];
  agenda: { id: string; startsAt: string; duration: string; title: string; who: string; type: string; typeColor: string }[];
  sponsors: { id: string; tier: string; name: string }[];
  faqs: { id: string; question: string; answer: string }[];
  seats: SeatCell[];
  tables: SeatCell[];
  poll: { question: string; options: PollOption[] } | null;
  rooms: EventRoom[];
  modules: EventModules;
};

export function PageRuntime({
  event,
  blocks,
  forms,
  edit = false,
  selectedId,
  onSelect,
  preview = false,
  device = "desktop",
  onDropWidget,
  onMove,
  onDup,
  onHide,
  onDel,
}: {
  event: PageEventData;
  blocks: PageBlock[];
  forms: RuntimeForm[];
  edit?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  preview?: boolean;
  device?: "desktop" | "tablet" | "mobile";
  onDropWidget?: (raw: string, beforeId?: string) => void;
  onMove?: (id: string, dir: -1 | 1) => void;
  onDup?: (id: string) => void;
  onHide?: (id: string) => void;
  onDel?: (id: string) => void;
}) {
  const visible = blocks.filter((b) => {
    if (b.hidden && !edit) return false;
    if (device === "desktop" && b.visibleDesktop === false) return false;
    if (device === "tablet" && b.visibleTablet === false) return false;
    if (device === "mobile" && b.visibleMobile === false) return false;
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {visible.map((b) => {
        const def = PAGE_BY_KEY[b.key];
        const selected = edit && selectedId === b.id;
        return (
          <div
            key={b.id}
            onClick={() => onSelect?.(b.id)}
            onDragOver={(e) => {
              if (!onDropWidget) return;
              e.preventDefault();
            }}
            onDrop={(e) => {
              if (!onDropWidget) return;
              e.preventDefault();
              e.stopPropagation();
              onDropWidget(e.dataTransfer.getData("text/plain"), b.id);
            }}
            style={{
              position: "relative",
              background: b.bg === "surface-2" ? "var(--surface-2)" : b.bg === "primary-soft" ? "var(--primary-soft)" : b.theme === "dark" ? "#15171c" : "var(--surface)",
              border: `2px solid ${selected ? "var(--primary)" : "transparent"}`,
              outline: selected ? "none" : "1px solid var(--border)",
              borderRadius: b.width === "full" ? 0 : (b.radius ?? 12),
              overflow: "hidden",
              opacity: b.hidden ? 0.45 : 1,
              cursor: edit ? "pointer" : "default",
              transition: "border-color .12s",
              textAlign: b.align ?? "left",
            }}
          >
            {edit && selected ? (
              <BlockTools
                onUp={() => onMove?.(b.id, -1)}
                onDown={() => onMove?.(b.id, 1)}
                onDup={() => onDup?.(b.id)}
                onHide={() => onHide?.(b.id)}
                onDel={() => onDel?.(b.id)}
              />
            ) : null}
            {edit && def?.bind ? (
              <div style={{ position: "absolute", top: 8, left: 8, zIndex: 5, display: "inline-flex", alignItems: "center", gap: 4, fontSize: 9.5, fontWeight: 700, background: "var(--primary-soft)", color: "var(--primary)", padding: "3px 7px", borderRadius: 20 }}>
                <Pico d="M13 2 3 14h9l-1 8 10-12h-9z" size={9} />
                {def.bind}
              </div>
            ) : null}
            <BlockView event={event} block={b} forms={forms} preview={preview} />
          </div>
        );
      })}
    </div>
  );
}

function BlockView({ event, block, forms, preview }: { event: PageEventData; block: PageBlock; forms: RuntimeForm[]; preview: boolean }) {
  const def = PAGE_BY_KEY[block.key];
  const arch = def?.arch ?? "text";
  const heading = block.heading || def?.label || "";
  const cta = block.cta || "Register";

  if (arch === "hero") {
    return (
      <div style={{ background: "linear-gradient(135deg,#ff8534,#e65c00)", padding: "44px 34px", color: "#fff" }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", opacity: 0.85 }}>{event.venue || "Event"}</div>
        <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-.7px", marginTop: 8, lineHeight: 1.1 }}>{event.name}</div>
        <div style={{ fontSize: 13.5, opacity: 0.9, marginTop: 8, maxWidth: 440, lineHeight: 1.5 }}>{event.tagline}</div>
        <div style={{ display: "flex", gap: 16, marginTop: 14, fontSize: 12, fontWeight: 600, opacity: 0.92 }}>
          <span>{fmtDateLong(event.startsAt)}</span>
          <span>{event.venue}</span>
        </div>
        <span style={{ display: "inline-flex", marginTop: 18, background: "#fff", color: "#e65c00", fontWeight: 700, fontSize: 13, padding: "10px 20px", borderRadius: 9 }}>{cta}</span>
      </div>
    );
  }

  if (arch === "meta") {
    return (
      <div style={{ padding: "22px 30px", display: "flex", gap: 26, flexWrap: "wrap" }}>
        <Meta label="Date" value={fmtDateLong(event.startsAt)} />
        <Meta label="Venue" value={event.venue || "To be announced"} />
        <Meta label="City" value={event.city || "—"} />
        <div>
          <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--text-3)", fontWeight: 700 }}>Status</div>
          <div style={{ marginTop: 4 }}><Chip tone={eventStatusChip(event.status)}>{prettyEnum(event.status)}</Chip></div>
        </div>
      </div>
    );
  }

  if (arch === "text") {
    const body = block.text || (block.key === "about" || block.key === "heading" ? event.description : "");
    return (
      <div style={{ padding: "26px 30px" }}>
        {block.showHeading !== false ? <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.3px" }}>{heading === "Rich Text" ? "About this event" : heading}</div> : null}
        <div style={{ fontSize: 13.5, lineHeight: 1.65, color: "var(--text-2)", marginTop: 12, whiteSpace: "pre-wrap" }}>{body || "Add copy in the Content tab."}</div>
      </div>
    );
  }

  if (arch === "grid" && (def?.gridKind === "tickets" || block.key === "tickets" || block.key === "selector")) {
    if (!event.tickets.length) return <Pad><EmptyState title="No tickets" body="Ticket types for this event will appear here when they are created." /></Pad>;
    return (
      <Pad>
        <H>{heading}</H>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
          {event.tickets.map((t) => (
            <div key={t.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, textAlign: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{t.name}</div>
              <div style={{ fontSize: 20, fontWeight: 800, margin: "8px 0" }}>{t.priceLabel}</div>
              <div style={{ fontSize: 11, color: "var(--text-3)" }}>{t.remain} remaining</div>
            </div>
          ))}
        </div>
      </Pad>
    );
  }

  if (arch === "grid" && (def?.gridKind === "people" || block.key === "speakers" || block.key === "hosts")) {
    if (!event.speakers.length) return <Pad><EmptyState title="No speakers yet" body="Speakers added on the event will appear in this grid." /></Pad>;
    return (
      <Pad>
        <H>{heading}</H>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
          {event.speakers.map((s) => (
            <div key={s.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, textAlign: "center" }}>
              <span style={{ width: 42, height: 42, borderRadius: "50%", background: s.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, margin: "0 auto 9px" }}>{s.initials}</span>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{s.name}</div>
              <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>{s.role}</div>
            </div>
          ))}
        </div>
      </Pad>
    );
  }

  if (arch === "grid" && (def?.gridKind === "sponsors" || block.key === "sponsors" || block.key === "logos")) {
    if (!event.sponsors.length) return <Pad><EmptyState title="No sponsors" body="Sponsors added on the event will appear here." /></Pad>;
    return (
      <Pad>
        <H>{heading}</H>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
          {event.sponsors.map((s) => (
            <div key={s.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, textAlign: "center", fontWeight: 800, letterSpacing: ".05em", color: "var(--text-3)" }}>{s.name}</div>
          ))}
        </div>
      </Pad>
    );
  }

  if (arch === "grid") {
    const cells =
      def?.gridKind === "features"
        ? [{ title: "Fast setup", sub: "Launch in minutes" }, { title: "Secure", sub: "Enterprise-grade" }, { title: "Scalable", sub: "Grows with you" }]
        : [{ title: "Item 1", sub: "" }, { title: "Item 2", sub: "" }, { title: "Item 3", sub: "" }];
    return (
      <Pad>
        <H>{heading}</H>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
          {cells.map((c) => (
            <div key={c.title} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, textAlign: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{c.title}</div>
              {c.sub ? <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>{c.sub}</div> : null}
            </div>
          ))}
        </div>
      </Pad>
    );
  }

  if (arch === "list" && (def?.listKind === "agenda" || block.key === "agenda" || block.key === "sessions")) {
    if (!event.agenda.length) return <Pad><EmptyState title="Agenda is empty" body="Agenda items from this event will list here." /></Pad>;
    return (
      <Pad>
        <H>{heading}</H>
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {event.agenda.map((r) => (
            <div key={r.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: "11px 13px", border: "1px solid var(--border)", borderRadius: 9 }}>
              <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: "var(--primary)", minWidth: 38 }}>{r.startsAt}</span>
              <span style={{ fontSize: 13, fontWeight: 500 }}>{r.title}</span>
            </div>
          ))}
        </div>
      </Pad>
    );
  }

  if (arch === "list" && (def?.listKind === "faq" || block.key === "faq")) {
    return <FaqBlock event={event} heading={heading} />;
  }

  if (block.key === "hotelsearch") {
    return (
      <Pad>
        <H>{heading || "Find a room"}</H>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {["Check-in date", "Check-out date", "Guests"].map((label) => (
            <div key={label}>
              <div style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600, marginBottom: 4 }}>{label}</div>
              <div style={{ height: 36, border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface-2)" }} />
            </div>
          ))}
        </div>
        <span style={{ display: "inline-flex", marginTop: 14, background: "var(--primary)", color: "#fff", fontWeight: 700, fontSize: 13, padding: "10px 20px", borderRadius: 9 }}>{cta === "Register" ? "Search rooms" : cta}</span>
      </Pad>
    );
  }

  if (block.key === "bookingsummary") {
    return <BookingSummary event={event} heading={heading} />;
  }

  if (block.key === "amenities") {
    return <AmenitiesBlock event={event} block={block} heading={heading} />;
  }

  if (arch === "form") {
    const form = forms.find((f) => f.id === block.formId) ?? ((block.key === "regform" || def?.formKind === "reg" || def?.formKind === "survey") ? forms[0] : undefined);
    if (!form) {
      return <Pad><EmptyState title="Connect a form" body="Choose a published form in the Data tab. Submissions use the live published schema." /></Pad>;
    }
    return (
      <Pad>
        <H>{heading === "Registration Form" ? form.name : heading}</H>
        <FormRuntime form={form} preview={preview} compact />
      </Pad>
    );
  }

  if (arch === "countdown") {
    return <Countdown startsAt={event.startsAt} />;
  }

  if (arch === "cta") {
    return (
      <div style={{ padding: "26px 30px", textAlign: "center" }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{block.heading || `Ready to join ${event.name}?`}</div>
        <span style={{ display: "inline-flex", marginTop: 12, background: "var(--primary)", color: "#fff", fontWeight: 700, fontSize: 13, padding: "11px 22px", borderRadius: 9 }}>{cta}</span>
      </div>
    );
  }

  if (arch === "map") {
    if (block.key === "seatmap") {
      if (!event.seats.length) return <Pad><EmptyState title="Seating not configured" body="Set rows and seats per row in this block’s Data tab." /></Pad>;
      return (
        <Pad>
          <H>{heading}</H>
          <SeatGrid seats={event.seats} />
        </Pad>
      );
    }
    if (block.key === "tablemap") {
      if (!event.tables.length) return <Pad><EmptyState title="Tables not configured" body="Set table count in this block’s Data tab." /></Pad>;
      return (
        <Pad>
          <H>{heading}</H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10 }}>
            {event.tables.map((t) => (
              <div key={t.id} style={{ border: `1px solid ${t.taken ? "var(--border)" : "var(--primary-border)"}`, background: t.taken ? "var(--surface-3)" : "var(--primary-soft)", borderRadius: 10, padding: 12, textAlign: "center", fontSize: 12, fontWeight: 700, color: t.taken ? "var(--text-3)" : "var(--primary)" }}>
                {t.label}{t.taken ? " · reserved" : ""}
              </div>
            ))}
          </div>
        </Pad>
      );
    }
    return (
      <Pad>
        <H>{heading}</H>
        <div style={{ fontWeight: 700 }}>{event.venue}</div>
        <div style={{ color: "var(--text-2)", fontSize: 13 }}>{event.city}</div>
      </Pad>
    );
  }

  if (arch === "poll") {
    return <PollBlock event={event} heading={heading} resultsOnly={block.key === "results"} rating={block.key === "rating"} />;
  }

  if (arch === "room") {
    return <RoomsBlock event={event} heading={heading} search={block.key === "hotelsearch"} selectable={block.key === "roomselect"} />;
  }

  if (arch === "qr") {
    return (
      <div style={{ padding: "26px 30px", display: "flex", gap: 20, alignItems: "center" }}>
        <div style={{ width: 110, height: 110, borderRadius: 12, background: "#fff", border: "1px solid var(--border)", display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 4, padding: 12 }}>
          {Array.from({ length: 25 }).map((_, i) => (
            <span key={i} style={{ background: [0, 1, 2, 4, 5, 6, 8, 10, 12, 14, 16, 18, 19, 20, 22, 23, 24].includes(i) ? "#15171c" : "transparent", borderRadius: 1 }} />
          ))}
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800 }}>{event.name}</div>
          <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>Digital ticket · Pro Pass</div>
          <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 8 }} className="mono">REG-preview</div>
          <div style={{ fontSize: 11, color: "var(--success)", fontWeight: 600, marginTop: 8 }}>Scan at venue to check in</div>
        </div>
      </div>
    );
  }

  if (arch === "stats") {
    return (
      <div style={{ padding: "26px 30px", display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, textAlign: "center" }}>
        <Stat n={String(event.tickets.length)} l="Ticket types" />
        <Stat n={String(event.speakers.length)} l="Speakers" />
        <Stat n={String(event.agenda.length)} l="Sessions" />
        <Stat n={String(event.faqs.length)} l="FAQs" />
      </div>
    );
  }

  if (arch === "columns") {
    return (
      <div style={{ padding: "24px 30px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={{ height: 90, border: "1px dashed var(--border-strong)", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-3)", fontSize: 11 }} className="mono">column</div>
        <div style={{ height: 90, border: "1px dashed var(--border-strong)", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-3)", fontSize: 11 }} className="mono">column</div>
      </div>
    );
  }

  if (arch === "divider") {
    return <div style={{ padding: "18px 30px" }}><div style={{ height: 1, background: "var(--border)" }} /></div>;
  }

  if (arch === "media") {
    return (
      <div style={{ padding: "22px 30px" }}>
        <div style={{ height: 150, borderRadius: 10, background: "repeating-linear-gradient(135deg,var(--surface-3) 0 14px,var(--surface-2) 14px 28px)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-3)", fontSize: 11 }} className="mono">image</div>
      </div>
    );
  }

  if (arch === "pricing") {
    if (!event.tickets.length) return <Pad><EmptyState title="No pricing" body="Ticket types drive this table." /></Pad>;
    return (
      <Pad>
        <H>Pricing</H>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
          {event.tickets.slice(0, 3).map((t) => (
            <div key={t.id} style={{ border: "1px solid var(--border)", borderRadius: 11, padding: 16, textAlign: "center" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-2)" }}>{t.name}</div>
              <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-1px", margin: "8px 0" }}>{t.priceLabel}</div>
            </div>
          ))}
        </div>
      </Pad>
    );
  }

  if (arch === "testimonial") {
    const quotes = [
      { quote: "The smoothest event we've ever run.", name: "Amara Reeve", role: "Director of Events", av: "AR" },
      { quote: "Registration just worked — for 2,000 people.", name: "Marcus Chen", role: "CTO, Northwind", av: "MC" },
    ];
    return (
      <div style={{ padding: "26px 30px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          {quotes.map((t) => (
            <div key={t.name} style={{ border: "1px solid var(--border)", borderRadius: 11, padding: 16 }}>
              <div style={{ fontSize: 13, lineHeight: 1.55 }}>“{t.quote}”</div>
              <div style={{ display: "flex", alignItems: "center", gap: 9, marginTop: 12 }}>
                <span style={{ width: 30, height: 30, borderRadius: "50%", background: "var(--primary-soft)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>{t.av}</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>{t.name}</div>
                  <div style={{ fontSize: 10.5, color: "var(--text-3)" }}>{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Pad>
      <H>{heading}</H>
      <div style={{ fontSize: 12.5, color: "var(--text-3)" }}>{block.text || "Content block"}</div>
    </Pad>
  );
}

function BlockTools({ onUp, onDown, onDup, onHide, onDel }: { onUp: () => void; onDown: () => void; onDup: () => void; onHide: () => void; onDel: () => void }) {
  const btn: CSSProperties = { width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: "rgba(255,255,255,.85)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" };
  return (
    <div style={{ position: "absolute", top: 8, right: 8, zIndex: 5, display: "flex", gap: 3, background: "var(--nav-bg)", borderRadius: 8, padding: 3, boxShadow: "var(--sh-md)" }} onClick={(e) => e.stopPropagation()}>
      <button type="button" style={btn} title="Move up" onClick={onUp}><Pico d="m18 15-6-6-6 6" size={13} /></button>
      <button type="button" style={btn} title="Move down" onClick={onDown}><Pico d="m6 9 6 6 6-6" size={13} /></button>
      <button type="button" style={btn} title="Duplicate" onClick={onDup}><Pico d={["M9 9h11v11H9z", "M5 15V5a2 2 0 0 1 2-2h10"]} size={13} /></button>
      <button type="button" style={btn} title="Toggle visibility" onClick={onHide}><Pico d={["M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"]} size={13} /></button>
      <button type="button" style={{ ...btn, color: "#ff9d7a" }} title="Delete" onClick={onDel}><Pico d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" size={13} /></button>
    </div>
  );
}
function Pad({ children }: { children: ReactNode }) {
  return <div style={{ padding: "24px 30px" }}>{children}</div>;
}
function H({ children }: { children: ReactNode }) {
  return <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>{children}</div>;
}
function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--text-3)", fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{value}</div>
    </div>
  );
}
function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div>
      <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-1px", color: "var(--primary)" }}>{n}</div>
      <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 3 }}>{l}</div>
    </div>
  );
}

function SeatGrid({ seats }: { seats: SeatCell[] }) {
  const cols = Math.max(
    1,
    seats.reduce((m, s) => {
      const n = Number(s.id.replace(/^[A-Z]+/, "")) || 0;
      return Math.max(m, n);
    }, 8),
  );
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(cols, 16)}, 1fr)`, gap: 6 }}>
      {seats.map((s) => (
        <div
          key={s.id}
          title={s.label}
          style={{
            height: 28,
            borderRadius: 6,
            fontSize: 9,
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: s.taken ? "var(--surface-3)" : "var(--primary-soft)",
            color: s.taken ? "var(--text-3)" : "var(--primary)",
            border: `1px solid ${s.taken ? "var(--border)" : "var(--primary-border)"}`,
          }}
        >
          {s.label}
        </div>
      ))}
    </div>
  );
}

function PollBlock({ event, heading, resultsOnly = false, rating = false }: { event: PageEventData; heading: string; resultsOnly?: boolean; rating?: boolean }) {
  const poll = event.poll;
  const [picked, setPicked] = useState<string | null>(null);
  const [local, setLocal] = useState(poll);
  const [busy, setBusy] = useState(false);
  if (!local?.options.length) {
    return <Pad><EmptyState title={rating ? "Rating not configured" : "Poll not configured"} body="Add a question and options in this block’s Data tab." /></Pad>;
  }
  const total = local.options.reduce((s, o) => s + o.votes, 0);
  async function vote(optionId: string) {
    if (resultsOnly || picked || busy) return;
    setBusy(true);
    const res = await fetch(`/api/runtime/events/${event.id}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId }),
    });
    const data = await res.json();
    setBusy(false);
    if (res.ok && data.poll) {
      setLocal(data.poll);
      setPicked(optionId);
    }
  }
  return (
    <Pad>
      <H>{heading}</H>
      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>{local.question}</div>
      {local.options.map((o) => {
        const pct = total ? Math.round((o.votes / total) * 100) : 0;
        return (
          <button
            key={o.id}
            type="button"
            disabled={resultsOnly || !!picked || busy}
            onClick={() => vote(o.id)}
            style={{ display: "block", width: "100%", textAlign: "left", marginBottom: 8, border: "1px solid var(--border)", borderRadius: 9, padding: "10px 12px", background: picked === o.id ? "var(--primary-soft)" : "var(--surface)", cursor: resultsOnly || picked ? "default" : "pointer", fontFamily: "inherit" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600 }}>
              <span>{o.label}</span>
              <span className="mono">{resultsOnly || picked || total ? `${pct}%` : rating ? "Rate" : "Vote"}</span>
            </div>
            <div style={{ height: 6, background: "var(--surface-3)", borderRadius: 99, marginTop: 8, overflow: "hidden" }}>
              <div style={{ width: `${pct}%`, height: "100%", background: "var(--primary)" }} />
            </div>
          </button>
        );
      })}
    </Pad>
  );
}

function RoomsBlock({ event, heading, search, selectable = false }: { event: PageEventData; heading: string; search: boolean; selectable?: boolean }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const rooms = event.rooms.filter((r) => !q || `${r.name} ${r.details}`.toLowerCase().includes(q.toLowerCase()));
  if (!event.rooms.length) {
    return <Pad><EmptyState title="No rooms listed" body="Add rooms in this block’s Data tab. Room inventory is stored on this event." /></Pad>;
  }
  return (
    <Pad>
      <H>{heading}</H>
      {search ? <input className="field" placeholder="Search rooms…" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12 }} /> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {rooms.map((r) => (
          <div
            key={r.id}
            onClick={() => selectable && setPicked(r.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              border: `1px solid ${picked === r.id ? "var(--primary)" : "var(--border)"}`,
              background: picked === r.id ? "var(--primary-soft)" : "var(--surface)",
              borderRadius: 10,
              padding: "12px 14px",
              cursor: selectable ? "pointer" : "default",
            }}
          >
            <div style={{ width: 64, height: 48, borderRadius: 8, background: "repeating-linear-gradient(135deg,var(--surface-3) 0 10px,var(--surface-2) 10px 20px)", flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>{r.name}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 2 }}>{r.details || `${r.remain} left`}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 13.5, fontWeight: 700 }} className="mono">{r.priceLabel || "—"}</div>
              <span style={{ display: "inline-flex", marginTop: 6, background: "var(--primary)", color: "#fff", fontWeight: 700, fontSize: 11, padding: "6px 12px", borderRadius: 7 }}>{picked === r.id ? "Selected" : "Select"}</span>
            </div>
          </div>
        ))}
      </div>
      {!rooms.length ? <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 8 }}>No rooms match that search.</div> : null}
    </Pad>
  );
}

function BookingSummary({ event, heading }: { event: PageEventData; heading: string }) {
  if (!event.rooms.length) {
    return <Pad><EmptyState title="No rooms to summarize" body="Add rooms in the Data tab. This block totals live inventory — it does not invent bookings." /></Pad>;
  }
  const available = event.rooms.reduce((s, r) => s + r.remain, 0);
  return (
    <Pad>
      <H>{heading}</H>
      {event.rooms.map((r) => (
        <div key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
          <span style={{ fontWeight: 600 }}>{r.name}</span>
          <span className="mono">{r.priceLabel || "—"} · {r.remain} left</span>
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontWeight: 700, fontSize: 13 }}>
        <span>Available rooms</span>
        <span className="mono">{available}</span>
      </div>
    </Pad>
  );
}

function AmenitiesBlock({ event, block, heading }: { event: PageEventData; block: PageBlock; heading: string }) {
  const fromText = (block.text || "").split("\n").map((s) => s.trim()).filter(Boolean);
  const fromRooms = event.rooms.map((r) => r.details).filter(Boolean);
  const items = fromText.length ? fromText : fromRooms;
  if (!items.length) {
    return <Pad><EmptyState title="No amenities listed" body="Add one amenity per line in Content, or fill room details on this event." /></Pad>;
  }
  return (
    <Pad>
      <H>{heading}</H>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((item) => (
          <div key={item} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--primary)", flexShrink: 0 }} />
            {item}
          </div>
        ))}
      </div>
    </Pad>
  );
}

function FaqBlock({ event, heading }: { event: PageEventData; heading: string }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!event.faqs.length) return <Pad><EmptyState title="No FAQs" body="FAQs from this event will appear here." /></Pad>;
  return (
    <Pad>
      <H>{heading}</H>
      {event.faqs.map((f) => (
        <div key={f.id} className="card" style={{ marginBottom: 10 }}>
          <div onClick={() => setOpen(open === f.id ? null : f.id)} style={{ padding: 14, cursor: "pointer", fontWeight: 600 }}>{f.question}</div>
          {open === f.id ? <div style={{ padding: "0 14px 14px", fontSize: 12.5, color: "var(--text-2)" }}>{f.answer}</div> : null}
        </div>
      ))}
    </Pad>
  );
}

function Countdown({ startsAt }: { startsAt: string }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  const ms = new Date(startsAt).getTime() - now;
  const total = Math.max(0, ms);
  const parts = [
    { n: Math.floor(total / 86400000), l: "Days" },
    { n: Math.floor((total % 86400000) / 3600000), l: "Hours" },
    { n: Math.floor((total % 3600000) / 60000), l: "Min" },
    { n: Math.floor((total % 60000) / 1000), l: "Sec" },
  ];
  return (
    <div style={{ padding: "26px 30px", textAlign: "center" }}>
      <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--text-3)", fontWeight: 700, marginBottom: 12 }}>Starts in</div>
      <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
        {parts.map((c) => (
          <div key={c.l} style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 16px", minWidth: 64 }}>
            <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-1px" }}>{c.n}</div>
            <div style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: ".05em" }}>{c.l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
