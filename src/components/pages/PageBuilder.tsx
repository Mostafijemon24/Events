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
  PAGE_CAT_ICONS,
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

const PROP_TABS = [
  { key: "content", label: "Content" },
  { key: "data", label: "Data" },
  { key: "design", label: "Design" },
  { key: "layout", label: "Layout" },
  { key: "responsive", label: "Responsive" },
  { key: "visibility", label: "Visibility" },
  { key: "conditions", label: "Conditions" },
  { key: "advanced", label: "Advanced" },
] as const;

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
  const [tab, setTab] = useState<(typeof PROP_TABS)[number]["key"]>("content");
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

  function add(key: string, beforeId?: string) {
    const id = crypto.randomUUID();
    const block: PageBlock = { id, key, formId: key === "regform" || key === "survey" ? forms[0]?.id ?? null : null };
    const at = beforeId ? blocks.findIndex((b) => b.id === beforeId) : -1;
    const next = [...blocks];
    if (at >= 0) next.splice(at + 1, 0, block);
    else next.push(block);
    push(next, id);
  }

  function dropWidget(raw: string, beforeId?: string) {
    if (raw.startsWith("new:")) add(raw.slice(4), beforeId);
  }

  function toastMsg(m: string) {
    setToast(m);
    setTimeout(() => setToast(null), 2200);
  }

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <div className="builder-root" style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 18px", borderBottom: "1px solid var(--border)", background: "var(--surface)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ fontSize: 13.5, fontWeight: 700, whiteSpace: "nowrap" }}>{event.name} — Public page</span>
          {saved ? (
            <span style={{ fontSize: 11, color: "var(--success)", display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Pico d="M20 6 9 17l-5-5" size={12} />Saved
            </span>
          ) : (
            <span style={{ fontSize: 11, color: "var(--warning)" }}>{busy ? "Saving…" : "Unsaved"}</span>
          )}
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 9, padding: 3, gap: 2 }}>
          {PAGE_CONTEXTS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => { setCtx(k === "generic" ? "all" : k); setCat("All"); }} style={ctxChip(ctx === (k === "generic" ? "all" : k))}>{l}</button>
          ))}
        </div>
        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 9, padding: 3, gap: 2 }}>
          {DEVICES.map((d) => (
            <button key={d.key} type="button" onClick={() => setDevice(d.key)} style={{ ...ctxChip(device === d.key), width: 32, height: 30, padding: 0, justifyContent: "center" }}><Pico d={d.icon} size={14} /></button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 4 }}>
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
        </div>
        <button type="button" className="btn-ghost" onClick={() => setTemplates(true)}>
          <Pico d={["M3 3h7v7H3z", "M14 3h7v7h-7z", "M3 14h7v7H3z", "M14 14h7v7h-7z"]} size={14} />Templates
        </button>
        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 9, padding: 3, gap: 2 }}>
          <button type="button" onClick={() => setMode("edit")} style={ctxChip(mode === "edit")}>Edit</button>
          <button type="button" onClick={() => setMode("preview")} style={ctxChip(mode === "preview")}>Preview</button>
        </div>
        <button type="button" className="btn-ghost" onClick={() => setEmbed(true)}>
          <Pico d="m16 18 6-6-6-6M8 6l-6 6 6 6" size={14} />Embed
        </button>
        <button type="button" className="btn-primary" onClick={async () => { await persist(blocks, true); toastMsg("Page published"); }}>
          <Pico d="M22 2 11 13M22 2l-7 20-4-9-9-4z" size={14} />Publish
        </button>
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
                  <button
                    key={c.key}
                    type="button"
                    className="builder-lib-card"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", `new:${c.key}`);
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => add(c.key)}
                    style={libCard}
                  >
                    <span style={{ color: "var(--text-2)" }}><Pico d={PAGE_CAT_ICONS[c.cat] || "M4 4h16v16H4z"} size={15} /></span>
                    <span style={{ fontSize: 10.5, fontWeight: 500, lineHeight: 1.25 }}>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <div style={{ flex: 1, minWidth: 0, overflowY: "auto", background: "var(--bg)", padding: 24 }}>
          {mode === "preview" ? (
            <div style={{ maxWidth: 960, margin: "0 auto 14px", display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, background: "var(--warning-soft)", color: "var(--warning)", padding: "8px 13px", borderRadius: 9, fontWeight: 600 }}>
              <Pico d={["M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"]} size={14} />
              Preview mode · using live event data — no registrations, seats or payments are created
            </div>
          ) : null}
          <div style={{ maxWidth: deviceW, margin: "0 auto", transition: "max-width .2s" }}>
            {blocks.length === 0 ? (
              <div style={{ border: "1.5px dashed var(--border-strong)", borderRadius: 12, padding: "60px 24px", textAlign: "center", background: "var(--surface)" }}>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Start building your event page</div>
                <div style={{ fontSize: 12.5, color: "var(--text-3)", marginTop: 6 }}>Add components from the left, or start from a template.</div>
                <button type="button" className="btn-primary" style={{ marginTop: 16 }} onClick={() => setTemplates(true)}>Choose a template</button>
              </div>
            ) : (
              <PageRuntime
                event={liveEvent}
                blocks={blocks}
                forms={forms}
                edit={mode === "edit"}
                selectedId={sel}
                onSelect={setSel}
                preview
                device={device}
                onDropWidget={mode === "edit" ? dropWidget : undefined}
                onMove={(id, dir) => {
                  const i = blocks.findIndex((b) => b.id === id);
                  const j = i + dir;
                  if (i < 0 || j < 0 || j >= blocks.length) return;
                  const n = [...blocks];
                  n.splice(j, 0, n.splice(i, 1)[0]!);
                  push(n);
                }}
                onDup={(id) => {
                  const i = blocks.findIndex((b) => b.id === id);
                  if (i < 0) return;
                  const copy = { ...blocks[i]!, id: crypto.randomUUID() };
                  const n = [...blocks];
                  n.splice(i + 1, 0, copy);
                  push(n, copy.id);
                }}
                onHide={(id) => push(blocks.map((x) => x.id === id ? { ...x, hidden: !x.hidden } : x))}
                onDel={(id) => {
                  const i = blocks.findIndex((b) => b.id === id);
                  const n = blocks.filter((x) => x.id !== id);
                  push(n, n[i - 1]?.id ?? n[0]?.id ?? null);
                }}
              />
            )}
            {mode === "edit" ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  dropWidget(e.dataTransfer.getData("text/plain"));
                }}
                style={{ border: "1.5px dashed var(--border-strong)", borderRadius: 11, padding: 16, textAlign: "center", color: "var(--text-3)", fontSize: 12, marginTop: 12 }}
              >
                + Click a component on the left to add it here
              </div>
            ) : null}
          </div>
        </div>

        {mode === "edit" ? (
          <div style={{ width: 270, flexShrink: 0, borderLeft: "1px solid var(--border)", background: "var(--surface)", display: "flex", flexDirection: "column" }}>
            {current && def ? (
              <>
                <div style={{ padding: "13px 14px", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{def.label}</div>
                  {def.bind ? (
                    <div style={{ fontSize: 10.5, color: "var(--primary)", fontWeight: 600, marginTop: 3, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Pico d="M13 2 3 14h9l-1 8 10-12h-9z" size={10} />{def.bind}
                    </div>
                  ) : null}
                </div>
                <div style={{ display: "flex", gap: 2, overflowX: "auto", padding: "8px 10px", borderBottom: "1px solid var(--border)" }}>
                  {PROP_TABS.map((t) => (
                    <button key={t.key} type="button" onClick={() => setTab(t.key)} style={propTab(tab === t.key)}>{t.label}</button>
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
                          <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4, lineHeight: 1.5 }}>Content updates automatically from your event data — no manual entry.</div>
                        </div>
                        <Field label="Data source">
                          <div className="set-input" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            {def.bind}<Pico d="m6 9 6 6 6-6" size={13} />
                          </div>
                        </Field>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                          <Field label="Limit"><input className="field" defaultValue="6" /></Field>
                          <Field label="Columns"><input className="field" defaultValue="3" /></Field>
                        </div>
                        <Field label="Sort by">
                          <div className="set-input" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            Display order<Pico d="m6 9 6 6 6-6" size={13} />
                          </div>
                        </Field>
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
                      <div style={{ fontSize: 12, color: "var(--text-3)", lineHeight: 1.6 }}>This is a static component — its content is set in the <b>Content</b> tab and isn&apos;t pulled from event data.</div>
                    )
                  )}
                  {tab === "layout" && (
                    <>
                      <Field label="Width">
                        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 8, padding: 3, gap: 2 }}>
                          {(["contained", "full"] as const).map((w) => (
                            <span key={w} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, width: w } : b))} style={{ ...seg((current.width ?? "contained") === w), flex: 1, textAlign: "center", textTransform: "capitalize" }}>{w === "contained" ? "Contained" : "Full width"}</span>
                          ))}
                        </div>
                      </Field>
                      <Field label="Vertical padding">
                        <input type="range" min={0} max={80} value={current.padY ?? 40} onChange={(e) => push(blocks.map((b) => b.id === current.id ? { ...b, padY: Number(e.target.value) } : b))} style={{ width: "100%", accentColor: "var(--primary)" }} />
                      </Field>
                      <Field label="Alignment">
                        <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 8, padding: 3, gap: 2 }}>
                          {(["left", "center", "right"] as const).map((a) => (
                            <span key={a} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, align: a } : b))} style={{ ...seg((current.align ?? "left") === a), flex: 1, textAlign: "center", textTransform: "capitalize" }}>{a === "left" ? "Left" : a === "center" ? "Center" : "Right"}</span>
                          ))}
                        </div>
                      </Field>
                    </>
                  )}
                  {tab === "responsive" && (
                    <>
                      <div style={{ fontSize: 11, color: "var(--text-3)", lineHeight: 1.5 }}>Control where this block appears.</div>
                      <Row label="Visible on desktop"><Toggle on={current.visibleDesktop !== false} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, visibleDesktop: current.visibleDesktop === false } : b))} /></Row>
                      <Row label="Visible on tablet"><Toggle on={current.visibleTablet !== false} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, visibleTablet: current.visibleTablet === false } : b))} /></Row>
                      <Row label="Visible on mobile"><Toggle on={current.visibleMobile !== false} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, visibleMobile: current.visibleMobile === false } : b))} /></Row>
                      <Field label="Mobile columns">
                        <div className="set-input" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          1 column<Pico d="m6 9 6 6 6-6" size={13} />
                        </div>
                      </Field>
                    </>
                  )}
                  {tab === "design" && (
                    <>
                      <Field label="Theme preset">
                        <div style={{ display: "flex", gap: 7 }}>
                          {(["light", "muted", "dark"] as const).map((t) => (
                            <span
                              key={t}
                              onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, theme: t } : b))}
                              style={{
                                flex: 1,
                                height: 30,
                                borderRadius: 7,
                                background: t === "light" ? "var(--surface)" : t === "muted" ? "var(--surface-3)" : "#15171c",
                                border: `${(current.theme ?? "light") === t ? 2 : 1}px solid ${(current.theme ?? "light") === t ? "var(--primary)" : "var(--border)"}`,
                                cursor: "pointer",
                              }}
                            />
                          ))}
                        </div>
                      </Field>
                      <Field label="Background">
                        <div style={{ display: "flex", gap: 7 }}>
                          {(["surface", "surface-2", "primary-soft"] as const).map((bg) => (
                            <span
                              key={bg}
                              onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, bg } : b))}
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: 7,
                                background: bg === "surface" ? "var(--surface)" : bg === "surface-2" ? "var(--surface-2)" : "var(--primary-soft)",
                                border: `${(current.bg ?? "surface") === bg ? 2 : 1}px solid ${(current.bg ?? "surface") === bg ? "var(--primary)" : "var(--border)"}`,
                                cursor: "pointer",
                              }}
                            />
                          ))}
                        </div>
                      </Field>
                      <Field label="Corner radius">
                        <input type="range" min={0} max={24} value={current.radius ?? 12} onChange={(e) => push(blocks.map((b) => b.id === current.id ? { ...b, radius: Number(e.target.value) } : b))} style={{ width: "100%", accentColor: "var(--primary)" }} />
                      </Field>
                      <Field label="Shadow">
                        <div className="set-input" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          Subtle<Pico d="m6 9 6 6 6-6" size={13} />
                        </div>
                      </Field>
                    </>
                  )}
                  {tab === "visibility" && (
                    <>
                      <div style={{ fontSize: 11, color: "var(--text-3)", lineHeight: 1.5 }}>Show this block only during selected event states.</div>
                      {LIFE.map(([k, label]) => (
                        <Row key={k} label={label}>
                          <Toggle
                            on={current.life?.[k] !== false}
                            onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, life: { ...(current.life ?? {}), [k]: current.life?.[k] === false } } : b))}
                          />
                        </Row>
                      ))}
                    </>
                  )}
                  {tab === "conditions" && (
                    <>
                      <div style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: 11, fontSize: 11.5, lineHeight: 1.7 }}>
                        <span style={{ color: "var(--text-3)" }}>SHOW IF </span>
                        <span style={{ fontWeight: 700, color: "var(--primary)" }}>Registration</span>{" "}
                        <span style={{ color: "var(--text-3)" }}>is</span>{" "}
                        <span style={{ fontWeight: 700 }}>Open</span>
                      </div>
                      <button type="button" style={{ width: "100%", height: 32, border: "1px dashed var(--border-strong)", borderRadius: 8, background: "none", color: "var(--text-2)", fontSize: 12, fontFamily: "inherit", cursor: "pointer", fontWeight: 600 }}>+ Add condition</button>
                    </>
                  )}
                  {tab === "advanced" && (
                    <>
                      <Field label="Anchor ID"><input className="field" style={{ height: 34 }} placeholder="e.g. tickets" value={current.anchor ?? ""} onChange={(e) => push(blocks.map((b) => b.id === current.id ? { ...b, anchor: e.target.value } : b))} /></Field>
                      <Field label="CSS class"><input className="field" style={{ height: 34 }} placeholder="Optional" value={current.cssClass ?? ""} onChange={(e) => push(blocks.map((b) => b.id === current.id ? { ...b, cssClass: e.target.value } : b))} /></Field>
                      <Row label="Include in page nav"><Toggle on={current.includeNav !== false} onClick={() => push(blocks.map((b) => b.id === current.id ? { ...b, includeNav: current.includeNav === false } : b))} /></Row>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div style={{ padding: "30px 20px", textAlign: "center", margin: "auto" }}>
                <div style={{ width: 42, height: 42, borderRadius: 11, background: "var(--surface-3)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 11px", color: "var(--text-3)" }}>
                  <Pico d="m12 19 7-7 3 3-7 7-3-3zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5zM2 2l7.586 7.586" size={20} />
                </div>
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
                  const next = t.blocks.map((k) => ({ id: crypto.randomUUID(), key: k, formId: k === "regform" || k === "survey" ? forms[0]?.id ?? null : null }));
                  push(next, next[0]?.id ?? null);
                  setCtx(t.ctx === "generic" ? "all" : t.ctx);
                  setTemplates(false);
                }} style={{ border: "1px solid var(--border)", borderRadius: 11, overflow: "hidden", cursor: "pointer" }}>
                  <div style={{ height: 74, background: "linear-gradient(135deg,#ff8534,#e65c00)", position: "relative" }}>
                    <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(135deg,rgba(255,255,255,.1) 0 2px,transparent 2px 16px)" }} />
                  </div>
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div className="label">{label}</div>{children}</div>;
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}><span style={{ fontSize: 12, fontWeight: 500 }}>{label}</span>{children}</div>;
}
function seg(on: boolean): CSSProperties {
  return { height: 28, padding: "0 11px", border: "none", borderRadius: 7, background: on ? "var(--surface)" : "transparent", color: on ? "var(--primary)" : "var(--text-3)", fontWeight: on ? 700 : 500, fontSize: 11.5, fontFamily: "inherit", cursor: "pointer", boxShadow: on ? "var(--sh-sm)" : "none", display: "inline-flex", alignItems: "center", justifyContent: "center" };
}
function ctxChip(on: boolean): CSSProperties {
  return { padding: "5px 11px", border: "none", borderRadius: 7, background: on ? "var(--surface)" : "transparent", color: on ? "var(--primary)" : "var(--text-3)", fontWeight: on ? 700 : 500, fontSize: 11.5, fontFamily: "inherit", cursor: "pointer", boxShadow: on ? "var(--sh-sm)" : "none", display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" };
}
function propTab(on: boolean): CSSProperties {
  return { padding: "6px 9px", borderRadius: 7, border: "none", background: on ? "var(--primary-soft)" : "transparent", color: on ? "var(--primary)" : "var(--text-2)", fontSize: 11, fontWeight: on ? 700 : 500, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit" };
}
function chip(on: boolean): CSSProperties {
  return { padding: "5px 10px", borderRadius: 20, border: `1px solid ${on ? "var(--primary)" : "var(--border)"}`, background: on ? "var(--primary-soft)" : "var(--surface)", color: on ? "var(--primary)" : "var(--text-2)", fontSize: 11, fontWeight: on ? 700 : 500, cursor: "pointer", whiteSpace: "nowrap" };
}
const LIFE: [string, string][] = [["draft", "Draft"], ["coming", "Coming soon"], ["reg_open", "Registration open"], ["sold_out", "Sold out"], ["live", "Live"], ["completed", "Completed"]];
const libCard: CSSProperties = { border: "1px solid var(--border)", borderRadius: 9, padding: "11px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 7, cursor: "pointer", background: "var(--surface-2)", textAlign: "center", fontFamily: "inherit", color: "inherit" };
