"use client";

import { useState } from "react";
import { createEvent, saveDraftEvent } from "@/app/(app)/events/actions";
import { Icons } from "@/components/icons";
import { Chip, Toggle } from "@/components/ui";

const STEPS = ["Basic Information", "Date & Location", "Registration", "Tickets", "Form", "Payment", "Email", "Automation", "Review", "Publish"];
const SUBS = [
  "Give your event a name, category, and description.",
  "When and where is it happening?",
  "How will attendees sign up?",
  "Set up ticket types and pricing.",
  "Choose what information to collect.",
  "Connect a payment provider.",
  "Configure confirmation and reminder emails.",
  "Automate the attendee journey.",
  "Review everything before you publish.",
  "Your event is ready to go live.",
];
const CATS = ["Conference", "Workshop", "Summit", "Meetup", "Retreat", "Webinar", "Graduation Ceremony", "Wedding Program"];
const VIS = ["Public — listed on your event page", "Unlisted — link only", "Private — invite only"];

export function CreateEventWizard() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [cat, setCat] = useState("Conference");
  const [desc, setDesc] = useState("");
  const [vis, setVis] = useState(VIS[0]!);
  const [visOpen, setVisOpen] = useState(false);
  const [org, setOrg] = useState("Nexus Events");
  const [start, setStart] = useState("2026-09-14T09:00");
  const [end, setEnd] = useState("2026-09-15T17:00");
  const [venue, setVenue] = useState("");
  const [address, setAddress] = useState("");
  const [virtual, setVirtual] = useState(false);
  const [timezone, setTimezone] = useState("America/Los_Angeles");
  const [city, setCity] = useState("");
  const [capacity, setCapacity] = useState(1000);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const progress = Math.round((step / 10) * 100);

  async function next() {
    if (step < 10) {
      setStep(step + 1);
      window.scrollTo?.(0, 0);
      return;
    }
    setBusy(true);
    await createEvent({
      name: name || "Tech Summit 2026",
      category: cat,
      description: desc,
      visibility: vis,
      organizer: org,
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(end).toISOString(),
      venueName: venue,
      venueAddress: address,
      city: city || address.split(",").slice(-2, -1)[0]?.trim(),
      timezone,
      capacity,
      virtual,
      publish: true,
    });
  }

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 24px 60px" }} className="fade-up">
      <div style={{ display: "grid", gridTemplateColumns: "248px 1fr", gap: 24, alignItems: "start" }}>
        <div className="card" style={{ padding: 16, position: "sticky", top: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: ".04em" }}>New event</div>
          <div style={{ fontSize: 11.5, color: "var(--text-3)", marginBottom: 12 }}>Step {step} of 10</div>
          <div style={{ height: 5, borderRadius: 4, background: "var(--surface-3)", overflow: "hidden", marginBottom: 14 }}>
            <div style={{ height: "100%", borderRadius: 4, background: "var(--primary)", width: `${progress}%`, transition: "width .25s" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {STEPS.map((label, i) => {
              const n = i + 1;
              const state = n < step ? "done" : n === step ? "current" : "todo";
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(n)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 11,
                    padding: "9px 11px",
                    borderRadius: 9,
                    cursor: "pointer",
                    background: state === "current" ? "var(--primary-soft)" : "transparent",
                    border: "none",
                    fontFamily: "inherit",
                    textAlign: "left",
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11,
                      fontWeight: 700,
                      background: state === "done" ? "var(--success)" : state === "current" ? "var(--primary)" : "var(--surface-3)",
                      color: state === "todo" ? "var(--text-3)" : "#fff",
                    }}
                  >
                    {state === "done" ? Icons.check({ size: 12, stroke: "#fff" }) : n}
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: state === "current" ? 600 : 500, color: state === "current" ? "var(--primary)" : state === "done" ? "var(--text)" : "var(--text-3)" }}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "22px 26px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.3px" }}>{STEPS[step - 1]}</div>
            <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 3 }}>{SUBS[step - 1]}</div>
          </div>
          <div style={{ padding: 26, minHeight: 320 }}>
            {step === 1 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 620 }}>
                <div>
                  <label className="label">Event name</label>
                  <input className="field" placeholder="e.g. Tech Summit 2026" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <label className="label">Category</label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {CATS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCat(c)}
                        style={{
                          padding: "7px 13px",
                          borderRadius: 20,
                          border: `1px solid ${c === cat ? "var(--primary)" : "var(--border)"}`,
                          background: c === cat ? "var(--primary-soft)" : "var(--surface)",
                          color: c === cat ? "var(--primary)" : "var(--text-2)",
                          fontSize: 12,
                          fontWeight: c === cat ? 600 : 500,
                          cursor: "pointer",
                          fontFamily: "inherit",
                        }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">Short description</label>
                  <textarea className="field" placeholder="A two-day summit for product and engineering leaders…" value={desc} onChange={(e) => setDesc(e.target.value)} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div style={{ position: "relative" }}>
                    <label className="label">Visibility</label>
                    <button type="button" className="field" onClick={() => setVisOpen((v) => !v)} style={{ display: "flex", alignItems: "center", cursor: "pointer", textAlign: "left" }}>
                      <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{vis}</span>
                      {Icons.chevronDown({ size: 15, style: { color: "var(--text-3)" } })}
                    </button>
                    {visOpen && (
                      <div className="card" style={{ position: "absolute", top: "100%", left: 0, right: 0, marginTop: 5, padding: 5, zIndex: 60, boxShadow: "var(--sh-lg)" }}>
                        {VIS.map((v) => (
                          <button key={v} type="button" onClick={() => { setVis(v); setVisOpen(false); }} style={{ display: "block", width: "100%", padding: "9px 11px", border: "none", background: v === vis ? "var(--primary-soft)" : "transparent", color: v === vis ? "var(--primary)" : "var(--text)", borderRadius: 7, textAlign: "left", cursor: "pointer", fontFamily: "inherit", fontSize: 12.5 }}>
                            {v}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="label">Organizer</label>
                    <input className="field" value={org} onChange={(e) => setOrg(e.target.value)} />
                  </div>
                </div>
              </div>
            )}
            {step === 2 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 620 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label className="label">Start date & time</label>
                    <input className="field" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
                  </div>
                  <div>
                    <label className="label">End date & time</label>
                    <input className="field" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="label">Timezone</label>
                  <input className="field" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
                </div>
                <div>
                  <label className="label">Venue name</label>
                  <input className="field" placeholder="Moscone Center West" value={venue} onChange={(e) => setVenue(e.target.value)} />
                </div>
                <div>
                  <label className="label">City</label>
                  <input className="field" placeholder="San Francisco" value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div>
                  <label className="label">Address</label>
                  <input className="field" placeholder="800 Howard St, San Francisco, CA 94103" value={address} onChange={(e) => setAddress(e.target.value)} />
                </div>
                <div>
                  <label className="label">Capacity</label>
                  <input className="field" type="number" value={capacity} onChange={(e) => setCapacity(Number(e.target.value) || 0)} />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "12px 14px", border: "1px solid var(--border)", borderRadius: 9, background: "var(--surface-2)" }} onClick={() => setVirtual((v) => !v)}>
                  <Toggle on={virtual} />
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>This is a virtual / hybrid event</div>
                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>Add a streaming link and access instructions</div>
                  </div>
                </div>
              </div>
            )}
            {step >= 3 && step <= 8 && (
              <GenericRows step={step} />
            )}
            {step === 9 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 680 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "13px 15px", border: "1px solid var(--success)", background: "var(--success-soft)", borderRadius: 10 }}>
                  {Icons.check({ size: 18, style: { color: "var(--success)" } })}
                  <div style={{ fontSize: 12.5, color: "var(--success)", fontWeight: 600 }}>All required steps are complete. Review the summary below before publishing.</div>
                </div>
                {STEPS.slice(0, 8).map((label, i) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 15px", border: "1px solid var(--border)", borderRadius: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                      <span style={{ width: 24, height: 24, borderRadius: "50%", background: "var(--success)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>{Icons.check({ size: 12 })}</span>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
                    </div>
                    <button type="button" onClick={() => setStep(i + 1)} style={{ border: "none", background: "none", color: "var(--primary)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Edit</button>
                  </div>
                ))}
              </div>
            )}
            {step === 10 && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "36px 20px" }}>
                <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--success-soft)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, color: "var(--success)" }}>{Icons.check({ size: 32 })}</div>
                <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-.3px" }}>Ready to publish</div>
                <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 6, maxWidth: 380 }}>Publishing opens registration, activates your automations, and makes the event page public. You can unpublish at any time.</div>
              </div>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "16px 26px", borderTop: "1px solid var(--border)", background: "var(--surface-2)" }}>
            {step > 1 ? (
              <button type="button" className="btn-ghost" onClick={() => setStep(Math.max(1, step - 1))}>
                {Icons.chevronLeft({ size: 14 })} Back
              </button>
            ) : (
              <span />
            )}
            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={async () => {
                  await saveDraftEvent({ name: name || "Untitled event", startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), venueName: venue, city, timezone });
                  setToast("Draft saved");
                  setTimeout(() => setToast(null), 2400);
                }}
              >
                Save draft
              </button>
              <button type="button" className="btn-primary" onClick={next} disabled={busy}>
                {step === 10 ? "Publish event" : step === 9 ? "Confirm & continue" : "Continue"}
                {Icons.chevronRight({ size: 14 })}
              </button>
            </div>
          </div>
        </div>
      </div>
      {toast && <div style={{ position: "fixed", bottom: 24, right: 24, background: "var(--nav-bg)", color: "#fff", padding: "12px 16px", borderRadius: 10, fontWeight: 600 }}>{toast}</div>}
    </div>
  );
}

function GenericRows({ step }: { step: number }) {
  const map: Record<number, [string, string, string, string][]> = {
    3: [["RG", "Standard registration", "Name, email, and ticket selection", "On"], ["RG", "Approval required", "Manually approve each registrant", "Off"], ["RG", "Waitlist", "Collect sign-ups once capacity is reached", "On"]],
    4: [["$", "General Admission", "$149 · 3,000 seats", "On sale"], ["$", "Pro Pass", "$349 · 1,200 seats", "On sale"], ["$", "VIP", "$899 · 800 seats", "On sale"]],
    5: [["F", "Registration form", "6 fields · 2 required", "Active"], ["F", "Conditional logic", "Show VIP preferences when ticket = VIP", "On"], ["F", "Consent", "Marketing opt-in checkbox", "On"]],
    6: [["P", "Stripe", "Cards, Apple Pay, Google Pay", "Connected"], ["P", "Invoicing", "Net-30 for enterprise buyers", "Off"], ["P", "Currency", "USD — United States Dollar", "Set"]],
    7: [["@", "Confirmation email", "Sent immediately after registration", "On"], ["@", "Reminder", "Sent 1 day before the event", "On"], ["@", "Receipt", "Attached to paid registrations", "On"]],
    8: [["A", "Registration → Confirmation", "Trigger on new registration", "Active"], ["A", "Payment reminder", "If unpaid after 1 day", "Active"], ["A", "Post-event follow-up", "Thank-you + feedback survey", "Draft"]],
  };
  const [on, setOn] = useState<Record<number, boolean>>({});
  return (
    <div style={{ maxWidth: 640, display: "flex", flexDirection: "column", gap: 14 }}>
      {(map[step] || []).map(([icon, title, desc, st], i) => {
        const isOn = on[i] ?? !(st === "Off" || st === "Draft");
        return (
          <div key={title} onClick={() => setOn((s) => ({ ...s, [i]: !isOn }))} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "15px 17px", border: `1px solid ${isOn ? "var(--border-strong)" : "var(--border)"}`, borderRadius: 11, cursor: "pointer" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
              <span style={{ width: 38, height: 38, borderRadius: 10, background: "var(--primary-soft)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14 }}>{icon}</span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{title}</div>
                <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 2 }}>{desc}</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Chip tone={isOn ? { bg: "var(--success-soft)", fg: "var(--success)" } : { bg: "var(--surface-3)", fg: "var(--text-3)" }}>{isOn ? (st === "On sale" ? "On sale" : st === "Active" ? "Active" : "On") : "Off"}</Chip>
              <Toggle on={isOn} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
