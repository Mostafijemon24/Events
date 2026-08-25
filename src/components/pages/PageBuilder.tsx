"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Pico } from "@/components/ui/Pico";
import { Toggle } from "@/components/ui";
import { EmbedDialog } from "@/components/builders/EmbedDialog";
import { PageRuntime, type PageEventData } from "@/components/pages/PageRuntime";
import type { RuntimeForm } from "@/components/forms/FormRuntime";
import {
  DEFAULT_PAGE_BLOCKS,
  PAGE_BY_KEY,
  PAGE_CATS,
  PAGE_CONTEXTS,
  PAGE_TEMPLATES,
  PAGE_WIDGETS,
  widgetVisibleInContext,
  type PageBlock,
} from "@/lib/pages/catalog";
import { pageDirectPath, pageEmbedSnippet, pageShortcode } from "@/lib/shortcodes";
import { mergeModules, seatingCells, tableCells, type EventModules } from "@/lib/events/modules";

const DEVICES = [
  { key: "desktop" as const, w: 960, icon: "M4 5h16v12H4zM8 21h8" },
  { key: "tablet" as const, w: 720, icon: "M6 3h12v18H6zM12 18h.01" },
  { key: "mobile" as const, w: 390, icon: "M8 2h8v20H8zM12 18h.01" },
];

const PROP_TABS = ["content", "data", "design", "layout", "responsive", "visibility", "advanced"] as const;

export function PageBuilder({
  event,
  initialBlocks,
  published,
  forms,
}: {
  event: PageEventData;
  initialBlocks: PageBlock[] | null;
  published: boolean;
  forms: RuntimeForm[];
}) {
  const [blocks, setBlocks] = useState<PageBlock[]>(initialBlocks?.length ? initialBlocks : DEFAULT_PAGE_BLOCKS);
  const [sel, setSel] = useState<string | null>((initialBlocks?.[0] ?? DEFAULT_PAGE_BLOCKS[0])?.id ?? null);
  const [hist, setHist] = useState<PageBlock[][]>([]);
  const [future, setFuture] = useState<PageBlock[][]>([]);
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [device, setDevice] = useState<(typeof DEVICES)[number]["key"]>("desktop");
  const [ctx, setCtx] = useState<string>("event");
  const [cat, setCat] = useState("All");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<(typeof PROP_TABS)[number]>("content");
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [embed, setEmbed] = useState(false);
  const [templates, setTemplates] = useState(false);
  const [isPublished, setIsPublished] = useState(published);
  const [modules, setModules] = useState<EventModules>(event.modules ?? {});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const liveEvent: PageEventData = {
    ...event,
    modules,
    seats: seatingCells(modules),
    tables: tableCells(modules),
    poll: modules.poll ?? null,
    rooms: modules.rooms ?? [],
  };

  const current = blocks.find((b) => b.id === sel) ?? null;
  const def = current ? PAGE_BY_KEY[current.key] : null;
  const library = PAGE_WIDGETS.filter((w) => widgetVisibleInContext(w, ctx) && (cat === "All" || w.cat === cat) && (!search || w.label.toLowerCase().includes(search.toLowerCase()) || w.cat.toLowerCase().includes(search.toLowerCase())));
  const deviceW = DEVICES.find((d) => d.key === device)?.w ?? 960;

  const persist = useCallback(async (next: PageBlock[], publish = false, nextModules: EventModules = modules) => {
    setBusy(true);
    const res = await fetch(`/api/events/${event.id}/page`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pageSchema: next, publish, modules: nextModules }),
    });
    setBusy(false);
    if (res.ok) {
      setSaved(true);
      if (publish) setIsPublished(true);
    }
  }, [event.id, modules]);

  const push = (next: PageBlock[], selected?: string | null) => {
    setHist((h) => [...h, blocks].slice(-40));
    setFuture([]);
    setBlocks(next);
    setSaved(false);
    if (selected !== undefined) setSel(selected);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => persist(next, false, modules), 900);
  };

  function saveModules(incoming: EventModules) {
    const next = mergeModules(modules, incoming);
    setModules(next);
    setSaved(false);
    persist(blocks, false, next);
  }

  function add(key: string) {
    const id = crypto.randomUUID();
    push([...blocks, { id, key, formId: key === "regform" ? forms[0]?.id ?? null : null }], id);
  }

  function toastMsg(m: string) {
    setToast(m);
    setTimeout(() => setToast(null), 2200);
  }

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const idx = current ? blocks.findIndex((b) => b.id === current.id) : -1;

  return (
    <div className="builder-root" style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 18px", borderBottom: "1px solid var(--border)", background: "var(--surface)", flexShrink: 0, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ fontSize: 13.5, fontWeight: 700, whiteSpace: "nowrap" }}>{event.name} — Public page</span>
          {saved ? <span style={{ fontSize: 11, color: "var(--success)", display: "inline-flex", alignItems: "center", gap: 4 }}>Saved</span> : <span style={{ fontSize: 11, color: "var(--warning)" }}>{busy ? "Saving…" : "Unsaved"}</span>}
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 9, padding: 3, gap: 2 }}>
          {PAGE_CONTEXTS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => { setCtx(k === "generic" ? "all" : k); setCat("All"); }} style={seg(ctx === (k === "generic" ? "all" : k))}>{l}</button>
          ))}
        </div>
        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 9, padding: 3, gap: 2 }}>
          {DEVICES.map((d) => (
            <button key={d.key} type="button" onClick={() => setDevice(d.key)} style={{ ...seg(device === d.key), width: 30, padding: 0, justifyContent: "center" }}><Pico d={d.icon} size={14} /></button>
          ))}
        </div>
        <button type="button" className="btn-ghost" style={{ width: 30, height: 30, padding: 0 }} disabled={!hist.length} onClick={() => {
          if (!hist.length) return;
          const prev = hist[hist.length - 1]!;
          setFuture((f) => [blocks, ...f].slice(0, 40));
          setHist((h) => h.slice(0, -1));
          setBlocks(prev);
          setSaved(false);
        }}><Pico d="M3 7v6h6M3 13a9 9 0 1 0 3-7L3 9" size={15} /></button>
        <button type="button" className="btn-ghost" style={{ width: 30, height: 30, padding: 0 }} disabled={!future.length} onClick={() => {
          if (!future.length) return;
          const [nx, ...rest] = future;
          setHist((h) => [...h, blocks].slice(-40));
          setFuture(rest);
          setBlocks(nx!);
          setSaved(false);
        }}><Pico d="M21 7v6h-6M21 13a9 9 0 1 1-3-7l3 3" size={15} /></button>
        <button type="button" className="btn-ghost" onClick={() => setTemplates(true)}>Templates</button>
        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 9, padding: 3, gap: 2 }}>
          <button type="button" onClick={() => setMode("edit")} style={seg(mode === "edit")}>Edit</button>
          <button type="button" onClick={() => setMode("preview")} style={seg(mode === "preview")}>Preview</button>
        </div>
        <button type="button" className="btn-ghost" onClick={() => setEmbed(true)}>Embed</button>
        <button type="button" className="btn-primary" onClick={async () => { await persist(blocks, true); toastMsg("Page published"); }}>Publish</button>
      </div>

      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {mode === "edit" ? (
          <div style={{ width: 250, flexShrink: 0, borderRight: "1px solid var(--border)", background: "var(--surface)", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "13px 14px 10px", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 9 }}>Components</div>
              <div style={{ display: "flex", alignItems: "center", gap: 7, height: 32, padding: "0 10px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface-2)" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search components…" style={{ flex: 1, border: "none", outline: "none", background: "none", fontFamily: "inherit", fontSize: 12 }} />
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 9 }}>
                {PAGE_CATS.map((c) => (
                  <span key={c} onClick={() => setCat(c)} style={chip(c === cat)}>{c}</span>
                ))}
              </div>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "12px 14px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {library.map((c) => (
                  <button key={c.key} type="button" onClick={() => add(c.key)} style={libCard}>
                    <span style={{ color: "var(--text-2)" }}><Pico d="M4 4h16v16H4z" size={15} /></span>
                    <span style={{ fontSize: 10.5, fontWeight: 500, lineHeight: 1.25 }}>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <div style={{ flex: 1, minWidth: 0, overflowY: "auto", background: "var(--bg)", padding: 24 }}>
          {mode === "preview" ? (
            <div style={{ maxWidth: 960, margin: "0 auto 14px", fontSize: 11.5, background: "var(--warning-soft)", color: "var(--warning)", padding: "8px 13px", borderRadius: 9, fontWeight: 600 }}>
              Preview mode · using live event data — no registrations are created by preview-only widgets except the real form runtime below
            </div>
          ) : null}
          <div style={{ maxWidth: deviceW, margin: "0 auto", transition: "max-width .2s" }}>
            {blocks.length === 0 ? (
              <div className="card" style={{ padding: 60, textAlign: "center" }}>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Start building your event page</div>
                <div style={{ fontSize: 12.5, color: "var(--text-3)", marginTop: 6 }}>Add components from the left, or start from a template.</div>
                <button type="button" className="btn-primary" style={{ marginTop: 16 }} onClick={() => setTemplates(true)}>Choose a template</button>
              </div>
            ) : (
              <div style={{ position: "relative" }}>
                {mode === "edit" && current ? (
                  <div style={{ position: "sticky", top: 8, zIndex: 6, display: "flex", justifyContent: "flex-end", marginBottom: -36, pointerEvents: "none" }}>
                    <div style={{ display: "flex", gap: 3, background: "var(--nav-bg)", borderRadius: 8, padding: 3, boxShadow: "var(--sh-md)", pointerEvents: "auto" }}>
                      <Mini onClick={() => { if (idx <= 0) return; const n = [...blocks]; n.splice(idx - 1, 0, n.splice(idx, 1)[0]!); push(n); }} title="Up">↑</Mini>
                      <Mini onClick={() => { if (idx < 0 || idx >= blocks.length - 1) return; const n = [...blocks]; n.splice(idx + 1, 0, n.splice(idx, 1)[0]!); push(n); }} title="Down">↓</Mini>
                      <Mini onClick={() => { if (!current) return; const id = crypto.randomUUID(); const n = [...blocks]; n.splice(idx + 1, 0, { ...current, id }); push(n, id); }} title="Duplicate">⧉</Mini>
                      <Mini onClick={() => { if (!current) return; push(blocks.map((x) => x.id === current.id ? { ...x, hidden: !x.hidden } : x)); }} title="Hide">◉</Mini>
                      <Mini danger onClick={() => { if (!current) return; const n = blocks.filter((x) => x.id !== current.id); push(n, n[idx - 1]?.id ?? n[0]?.id ?? null); }} title="Delete">✕</Mini>
                    </div>
                  </div>
                ) : null}
                <PageRuntime
                  event={liveEvent}
                  blocks={blocks}
                  forms={forms}
                  edit={mode === "edit"}
                  selectedId={sel}
                  onSelect={setSel}
                  preview
                  device={device}
                />
              </div>
            )}
            {mode === "edit" ? <div style={{ border: "1.5px dashed var(--border-strong)", borderRadius: 11, padding: 16, textAlign: "center", color: "var(--text-3)", fontSize: 12, marginTop: 12 }}>+ Click a component on the left to add it here</div> : null}
          </div>
        </div>

        {mode === "edit" ? (
          <div style={{ width: 270, flexShrink: 0, borderLeft: "1px solid var(--border)", background: "var(--surface)", display: "flex", flexDirection: "column" }}>
            {current && def ? (
              <>
                <div style={{ padding: "13px 14px", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{def.label}</div>
                  {def.bind ? <div style={{ fontSize: 10.5, color: "var(--primary)", fontWeight: 600, marginTop: 3 }}>{def.bind}</div> : null}
                </div>
                <div style={{ display: "flex", gap: 2, overflowX: "auto", padding: "8px 10px", borderBottom: "1px solid var(--border)" }}>
                  {PROP_TABS.map((t) => (
                    <button key={t} type="button" onClick={() => setTab(t)} style={{ ...seg(tab === t), textTransform: "capitalize", flex: "none", padding: "5px 9px" }}>{t}</button>
                  ))}
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 13 }}>
                  {tab === "content" && (
                    <>
                      <Field label="Block name"><div className="set-input">{def.label}</div></Field>
                      <Field label="Heading"><input className="field" style={{ height: 34 }} value={current.heading ?? ""} onChange={(e) => push(blocks.map((b) => b.id === current.id ? { ...b, heading: e.target.value } : b))} /></Field>
                      <Field label="Supporting text"><textarea className="field" value={current.text ?? ""} onChange={(e) => push(blocks.map((b) => b.id === current.id ? { ...b, text: e.target.value } : b))} /></Field>
                      <Field label="CTA"><input className="field" style={{ height: 34 }} value={current.cta ?? ""} onChange={(e) => push(blocks.map((b) => b.id === current.id ? { ...b, cta: e.target.value } : b))} /></Field>
                      <Row label="Show section heading"><Toggle on={current.showHeading !== false} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, showHeading: current.showHeading === false } : b))} /></Row>
                    </>
                  )}
                  {tab === "data" && (
                    def.bind ? (
                      <>
                        <div style={{ background: "var(--primary-soft)", border: "1px solid var(--primary-border)", borderRadius: 9, padding: "11px 12px" }}>
                          <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--primary)", fontWeight: 700 }}>Bound to</div>
                          <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>{def.bind}</div>
                          <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4, lineHeight: 1.5 }}>Content updates from this event. Taken seats and votes stay live even while the page draft is unpublished.</div>
                        </div>
                        {(current.key === "regform" || ((def.formKind === "reg" || def.arch === "form") && current.key !== "hotelsearch")) && (
                          <Field label="Form">
                            <select className="field" value={current.formId ?? ""} onChange={(e) => push(blocks.map((b) => b.id === current.id ? { ...b, formId: e.target.value || null } : b))}>
                              <option value="">Select a published form</option>
                              {forms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                            </select>
                          </Field>
                        )}
                        {current.key === "seatmap" && (
                          <>
                            <Field label="Rows">
                              <input className="field" type="number" min={0} max={26} value={modules.seating?.rows ?? 0} onChange={(e) => saveModules({ seating: { rows: Number(e.target.value) || 0, seatsPerRow: modules.seating?.seatsPerRow ?? 8, taken: modules.seating?.taken ?? [] } })} />
                            </Field>
                            <Field label="Seats per row">
                              <input className="field" type="number" min={0} max={24} value={modules.seating?.seatsPerRow ?? 0} onChange={(e) => saveModules({ seating: { rows: modules.seating?.rows ?? 8, seatsPerRow: Number(e.target.value) || 0, taken: modules.seating?.taken ?? [] } })} />
                            </Field>
                          </>
                        )}
                        {current.key === "tablemap" && (
                          <>
                            <Field label="Tables">
                              <input className="field" type="number" min={0} max={80} value={modules.tables?.count ?? 0} onChange={(e) => saveModules({ tables: { count: Number(e.target.value) || 0, seatsPerTable: modules.tables?.seatsPerTable ?? 8, taken: modules.tables?.taken ?? [] } })} />
                            </Field>
                            <Field label="Seats per table">
                              <input className="field" type="number" min={0} max={20} value={modules.tables?.seatsPerTable ?? 0} onChange={(e) => saveModules({ tables: { count: modules.tables?.count ?? 8, seatsPerTable: Number(e.target.value) || 0, taken: modules.tables?.taken ?? [] } })} />
                            </Field>
                          </>
                        )}
                        {(current.key === "poll" || current.key === "voting") && (
                          <>
                            <Field label="Question">
                              <input className="field" value={modules.poll?.question ?? ""} onChange={(e) => saveModules({ poll: { question: e.target.value, options: modules.poll?.options?.length ? modules.poll.options : [{ id: crypto.randomUUID(), label: "Option A", votes: 0 }, { id: crypto.randomUUID(), label: "Option B", votes: 0 }] } })} />
                            </Field>
                            <Field label="Options (one per line)">
                              <textarea
                                className="field"
                                value={(modules.poll?.options ?? []).map((o) => o.label).join("\n")}
                                onChange={(e) => {
                                  const labels = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean);
                                  const prev = modules.poll?.options ?? [];
                                  saveModules({
                                    poll: {
                                      question: modules.poll?.question || "Cast your vote",
                                      options: labels.map((label, i) => prev[i] ? { ...prev[i]!, label } : { id: crypto.randomUUID(), label, votes: 0 }),
                                    },
                                  });
                                }}
                              />
                            </Field>
                          </>
                        )}
                        {(current.key === "rooms" || current.key === "hotelsearch") && (
                          <>
                            {(modules.rooms ?? []).map((room, i) => (
                              <div key={room.id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                                <input className="field" placeholder="Room name" value={room.name} onChange={(e) => {
                                  const rooms = [...(modules.rooms ?? [])];
                                  rooms[i] = { ...room, name: e.target.value };
                                  saveModules({ rooms });
                                }} />
                                <input className="field" placeholder="Details" value={room.details} onChange={(e) => {
                                  const rooms = [...(modules.rooms ?? [])];
                                  rooms[i] = { ...room, details: e.target.value };
                                  saveModules({ rooms });
                                }} />
                                <div style={{ display: "flex", gap: 8 }}>
                                  <input className="field" placeholder="Price label" value={room.priceLabel} onChange={(e) => {
                                    const rooms = [...(modules.rooms ?? [])];
                                    rooms[i] = { ...room, priceLabel: e.target.value };
                                    saveModules({ rooms });
                                  }} />
                                  <input className="field" type="number" min={0} value={room.remain} onChange={(e) => {
                                    const rooms = [...(modules.rooms ?? [])];
                                    rooms[i] = { ...room, remain: Number(e.target.value) || 0 };
                                    saveModules({ rooms });
                                  }} />
                                </div>
                              </div>
                            ))}
                            <button type="button" className="btn-ghost" onClick={() => saveModules({ rooms: [...(modules.rooms ?? []), { id: crypto.randomUUID(), name: "Standard room", details: "", priceLabel: "$189 / night", remain: 4 }] })}>Add room</button>
                          </>
                        )}
                      </>
                    ) : (
                      <div style={{ fontSize: 12, color: "var(--text-3)", lineHeight: 1.6 }}>This is a static component — its content is set in the Content tab.</div>
                    )
                  )}
                  {tab === "layout" && (
                    <>
                      <Field label="Width">
                        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 8, padding: 3, gap: 2 }}>
                          {(["contained", "full"] as const).map((w) => (
                            <span key={w} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, width: w } : b))} style={{ ...seg((current.width ?? "contained") === w), flex: 1, textAlign: "center", textTransform: "capitalize" }}>{w}</span>
                          ))}
                        </div>
                      </Field>
                    </>
                  )}
                  {tab === "responsive" && (
                    <>
                      <Row label="Visible on desktop"><Toggle on={current.visibleDesktop !== false} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, visibleDesktop: current.visibleDesktop === false } : b))} /></Row>
                      <Row label="Visible on tablet"><Toggle on={current.visibleTablet !== false} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, visibleTablet: current.visibleTablet === false } : b))} /></Row>
                      <Row label="Visible on mobile"><Toggle on={current.visibleMobile !== false} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, visibleMobile: current.visibleMobile === false } : b))} /></Row>
                    </>
                  )}
                  {tab === "design" && <div style={{ fontSize: 12, color: "var(--text-3)" }}>Uses the Events AI design system — accent, radius, and type are inherited.</div>}
                  {tab === "visibility" && <div style={{ fontSize: 12, color: "var(--text-3)", lineHeight: 1.5 }}>This block follows the event’s public visibility. Hidden blocks stay in the editor but do not render on the live page.</div>}
                  {tab === "advanced" && <div style={{ fontSize: 12, color: "var(--text-3)" }}>Anchor and class hooks are reserved; the published page is the canonical Event ID.</div>}
                </div>
              </>
            ) : (
              <div style={{ padding: "30px 20px", textAlign: "center", margin: "auto" }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>No block selected</div>
                <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5, lineHeight: 1.5 }}>Click a block on the canvas to edit its content, data binding, design and conditions.</div>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {toast ? <div style={{ position: "fixed", bottom: 18, right: 18, background: "var(--nav-bg)", color: "#fff", padding: "10px 14px", borderRadius: 10, fontSize: 12.5, fontWeight: 600, zIndex: 80 }}>{toast}</div> : null}

      <EmbedDialog
        open={embed}
        onClose={() => setEmbed(false)}
        title="Embed page"
        subtitle={<>{event.name} · <span style={{ color: isPublished ? "var(--success)" : "var(--text-3)", fontWeight: 600 }}>{isPublished ? "Published" : "Draft"}</span></>}
        idLabel="Page ID"
        idValue={event.id}
        slug={event.slug}
        shortcode={pageShortcode(event.id)}
        directUrl={pageDirectPath(event.slug)}
        embedCode={pageEmbedSnippet(event.id)}
        note="Wherever this is placed, it renders <strong>this same page</strong> — the live published version, with all forms and tickets intact."
      />

      {templates ? (
        <div onClick={() => setTemplates(false)} style={{ position: "fixed", inset: 0, background: "rgba(15,19,25,.42)", backdropFilter: "blur(3px)", zIndex: 140, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div onClick={(e) => e.stopPropagation()} className="card" style={{ width: 640, maxWidth: "100%", borderRadius: 14, overflow: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Choose a starting template</div>
              <button type="button" className="btn-ghost" style={{ width: 30, height: 30, padding: 0 }} onClick={() => setTemplates(false)}>×</button>
            </div>
            <div style={{ padding: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, maxHeight: "70vh", overflowY: "auto" }}>
              {Object.entries(PAGE_TEMPLATES).map(([key, t]) => (
                <div key={key} onClick={() => {
                  const next = t.blocks.map((k) => ({ id: crypto.randomUUID(), key: k, formId: k === "regform" ? forms[0]?.id ?? null : null }));
                  push(next, next[0]?.id ?? null);
                  setCtx(t.ctx === "generic" ? "all" : t.ctx);
                  setTemplates(false);
                }} style={{ border: "1px solid var(--border)", borderRadius: 11, overflow: "hidden", cursor: "pointer" }}>
                  <div style={{ height: 74, background: event.banner || "linear-gradient(135deg,#ff8534,#e65c00)" }} />
                  <div style={{ padding: "12px 14px" }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t.title}</div>
                    <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 3 }}>{t.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Mini({ children, onClick, danger, title }: { children: string; onClick: () => void; danger?: boolean; title: string }) {
  return (
    <button type="button" title={title} onClick={(e) => { e.stopPropagation(); onClick(); }} style={{ width: 24, height: 24, border: "none", background: "transparent", color: danger ? "#f5b4b4" : "#fff", cursor: "pointer", fontSize: 12 }}>{children}</button>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div className="label">{label}</div>{children}</div>;
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}><span style={{ fontSize: 12, fontWeight: 500 }}>{label}</span>{children}</div>;
}
function seg(on: boolean): CSSProperties {
  return { height: 28, padding: "0 11px", border: "none", borderRadius: 7, background: on ? "var(--surface)" : "transparent", color: on ? "var(--primary)" : "var(--text-3)", fontWeight: on ? 700 : 500, fontSize: 11.5, fontFamily: "inherit", cursor: "pointer", boxShadow: on ? "var(--sh-sm)" : "none", display: "inline-flex", alignItems: "center" };
}
function chip(on: boolean): CSSProperties {
  return { padding: "5px 10px", borderRadius: 20, border: `1px solid ${on ? "var(--primary)" : "var(--border)"}`, background: on ? "var(--primary-soft)" : "var(--surface)", color: on ? "var(--primary)" : "var(--text-2)", fontSize: 11, fontWeight: on ? 700 : 500, cursor: "pointer", whiteSpace: "nowrap" };
}
const libCard: CSSProperties = { border: "1px solid var(--border)", borderRadius: 9, padding: "11px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 7, cursor: "pointer", background: "var(--surface-2)", textAlign: "center", fontFamily: "inherit", color: "inherit" };
