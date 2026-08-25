"use client";

import { useCallback, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Pico } from "@/components/ui/Pico";
import { Toggle } from "@/components/ui";
import { EmbedDialog } from "@/components/builders/EmbedDialog";
import { FormRuntime, type RuntimeTicket } from "@/components/forms/FormRuntime";
import { FIELD_CATALOG, FIELD_CATS, DEFAULT_FORM_STEPS, FIELD_BY_TYPE } from "@/lib/forms/catalog";
import { newCanvasField } from "@/lib/forms/codec";
import type { FormCanvasField, FormWidth } from "@/lib/forms/types";
import { formDirectPath, formEmbedSnippet, formShortcode } from "@/lib/shortcodes";

const DEVICES = [
  { key: "desktop" as const, w: 640, icon: "M4 5h16v12H4zM8 21h8" },
  { key: "tablet" as const, w: 480, icon: "M6 3h12v18H6zM12 18h.01" },
  { key: "mobile" as const, w: 360, icon: "M8 2h8v20H8zM12 18h.01" },
];

export function FormBuilder({
  formId,
  initialName,
  initialSlug,
  initialStatus,
  initialVersion,
  initialFields,
  initialSteps,
  eventId,
  events,
  tickets,
  sessions = [],
  seats = [],
  tables = [],
}: {
  formId: string | null;
  initialName: string;
  initialSlug: string;
  initialStatus: string;
  initialVersion: number;
  initialFields: FormCanvasField[];
  initialSteps: string[];
  eventId: string | null;
  events: { id: string; name: string }[];
  tickets: RuntimeTicket[];
  sessions?: { id: string; label: string; startsAt?: string }[];
  seats?: { id: string; label: string; taken?: boolean }[];
  tables?: { id: string; label: string; taken?: boolean }[];
}) {
  const [name, setName] = useState(initialName);
  const [fields, setFields] = useState<FormCanvasField[]>(initialFields);
  const [steps, setSteps] = useState(initialSteps.length ? initialSteps : DEFAULT_FORM_STEPS);
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState<string | null>(initialFields[0]?.id ?? null);
  const [past, setPast] = useState<FormCanvasField[][]>([]);
  const [future, setFuture] = useState<FormCanvasField[][]>([]);
  const [cat, setCat] = useState<(typeof FIELD_CATS)[number]>("All");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"elements" | "layers">("elements");
  const [device, setDevice] = useState<(typeof DEVICES)[number]["key"]>("desktop");
  const [event, setEvent] = useState(eventId);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [embed, setEmbed] = useState(false);
  const [preview, setPreview] = useState(false);
  const [pubOpen, setPubOpen] = useState(false);
  const [published, setPublished] = useState(initialStatus === "ACTIVE");
  const [version, setVersion] = useState(initialVersion);
  const [id, setId] = useState(formId);
  const [slug, setSlug] = useState(initialSlug);
  const [dragId, setDragId] = useState<string | null>(null);
  const router = useRouter();

  const current = fields.find((f) => f.id === sel) ?? null;
  const library = FIELD_CATALOG.filter((f) => (cat === "All" || f.cat === cat) && (!search || f.label.toLowerCase().includes(search.toLowerCase())));
  const stepFields = fields.filter((f) => (f.step || 0) === step);
  const deviceW = DEVICES.find((d) => d.key === device)?.w ?? 640;

  const push = useCallback((next: FormCanvasField[], extra?: { sel?: string | null }) => {
    setPast((p) => [...p, fields].slice(-40));
    setFuture([]);
    setFields(next);
    if (extra && "sel" in extra) setSel(extra.sel ?? null);
  }, [fields]);

  function toastMsg(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }

  function add(type: string) {
    const field = newCanvasField(type, step);
    push([...fields, field], { sel: field.id });
    toastMsg(`${FIELD_BY_TYPE[type]?.label ?? type} field added`);
  }

  async function persist(publish = false) {
    setBusy(true);
    const payload = {
      name,
      eventId: event,
      steps,
      publish,
      status: publish ? "ACTIVE" : "DRAFT",
      fields: fields.map((f) => ({
        id: f.id,
        type: f.type,
        label: f.label,
        required: f.required,
        placeholder: f.placeholder,
        width: f.width,
        step: f.step,
        logic: f.logic,
        bind: f.bind,
        choices: f.choices,
        kind: f.kind,
        content: f.content,
      })),
    };
    const res = await fetch(id ? `/api/forms/${id}` : "/api/forms", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      toastMsg(data.error || "Save failed");
      return false;
    }
    if (!id && data.id) {
      setId(data.id);
      router.replace(`/forms/${data.id}`);
    }
    if (data.slug) setSlug(data.slug);
    if (Array.isArray(data.fields) && data.fields.length) {
      setFields(data.fields.map((row: FormCanvasField) => ({
        ...row,
        choices: row.choices ?? [],
        logic: row.logic ?? null,
        placeholder: row.placeholder ?? "",
        width: row.width ?? "full",
        step: row.step ?? 0,
      })));
    }
    if (publish) {
      setPublished(true);
      setVersion(data.publishedVersion ?? version + 1);
    }
    router.refresh();
    return true;
  }

  function publishIssues() {
    const issues: string[] = [];
    if (!fields.length) issues.push("Form has no fields");
    const hasPay = fields.some((f) => f.type === "payment");
    const hasTicket = fields.some((f) => f.type === "ticket");
    if (hasPay && !hasTicket) issues.push("Payment summary needs a ticket selector");
    const hiddenReq = fields.find((f) => f.required && f.logic?.act === "Show");
    if (hiddenReq) issues.push(`“${hiddenReq.label}” is required but hidden by a rule`);
    return issues;
  }

  async function confirmPublish() {
    const issues = publishIssues();
    if (issues.length) {
      toastMsg(`Publish blocked — ${issues[0]}`);
      setPubOpen(false);
      return;
    }
    const ok = await persist(true);
    setPubOpen(false);
    if (ok) toastMsg(`Published v${version + 1} — live visitors use this snapshot until you publish again`);
  }

  return (
    <div className="builder-root">
      <div style={{ display: "flex", height: "100%", minHeight: 0 }}>
        <div style={{ width: 238, flexShrink: 0, borderRight: "1px solid var(--border)", background: "var(--surface)", overflowY: "auto", padding: "14px 14px 24px" }}>
          <div style={{ display: "flex", gap: 3, background: "var(--surface-3)", borderRadius: 9, padding: 3, marginBottom: 12 }}>
            {(["elements", "layers"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} style={segBtn(tab === t)}>{t === "elements" ? "Elements" : "Layers"}</button>
            ))}
          </div>
          {tab === "elements" ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 8, height: 34, padding: "0 11px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface-2)", marginBottom: 11 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search fields…" style={{ flex: 1, border: "none", outline: "none", background: "none", fontFamily: "inherit", fontSize: 12 }} />
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 13 }}>
                {FIELD_CATS.map((c) => (
                  <span key={c} onClick={() => setCat(c)} style={chip(c === cat)}>{c}</span>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {library.map((f) => (
                  <button key={f.type} type="button" onClick={() => add(f.type)} style={libCard}>
                    <span style={{ color: "var(--text-2)" }}><Pico d={f.icon} /></span>
                    <span style={{ fontSize: 10.5, fontWeight: 500, lineHeight: 1.2 }}>{f.label}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            steps.map((s, i) => (
              <div key={s}>
                <div onClick={() => setStep(i)} style={{ ...layerHead, background: i === step ? "var(--primary-soft)" : "transparent", color: i === step ? "var(--primary)" : "var(--text-2)" }}>
                  <span style={{ opacity: 0.6, fontSize: 10 }}>{i + 1}</span> {s}
                </div>
                {fields.filter((f) => (f.step || 0) === i).map((f) => (
                  <div key={f.id} onClick={() => { setStep(i); setSel(f.id); }} style={{ ...layerItem, color: f.id === sel ? "var(--primary)" : "var(--text-2)", fontWeight: f.id === sel ? 700 : 500 }}>
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: "currentColor", opacity: 0.5 }} />
                    {f.label}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0, overflowY: "auto", background: "var(--bg)", padding: "22px 24px" }}>
          <div style={{ maxWidth: 640, margin: "0 auto 14px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <button type="button" className="btn-ghost" style={{ width: 30, height: 30, padding: 0, justifyContent: "center" }} title="Undo" disabled={!past.length} onClick={() => {
                if (!past.length) return;
                const prev = past[past.length - 1]!;
                setFuture((f) => [...f, fields]);
                setPast((p) => p.slice(0, -1));
                setFields(prev);
              }}>
                <Pico d="M3 7v6h6M3 13a9 9 0 1 0 3-7.7L3 8" size={15} />
              </button>
              <button type="button" className="btn-ghost" style={{ width: 30, height: 30, padding: 0, justifyContent: "center" }} title="Redo" disabled={!future.length} onClick={() => {
                if (!future.length) return;
                const next = future[future.length - 1]!;
                setPast((p) => [...p, fields]);
                setFuture((f) => f.slice(0, -1));
                setFields(next);
              }}>
                <Pico d="M21 7v6h-6M21 13a9 9 0 1 1-3-7.7L21 8" size={15} />
              </button>
              <div style={{ display: "flex", background: "var(--surface-3)", borderRadius: 9, padding: 3, gap: 2, marginLeft: 6 }}>
                {DEVICES.map((d) => (
                  <button key={d.key} type="button" onClick={() => setDevice(d.key)} style={{ ...segBtn(device === d.key), width: 30, height: 26, padding: 0, justifyContent: "center" }}>
                    <Pico d={d.icon} size={14} />
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn-ghost" onClick={() => persist(false)} disabled={busy}>{busy ? "Saving…" : "Save"}</button>
              <button type="button" className="btn-ghost" onClick={() => setPreview(true)}>Preview</button>
              <button type="button" className="btn-ghost" onClick={() => setEmbed(true)} disabled={!id}>Embed</button>
              <button type="button" className="btn-primary" onClick={() => setPubOpen(true)}>Publish</button>
            </div>
          </div>

          <div style={{ maxWidth: deviceW, margin: "0 auto", transition: "max-width .25s ease" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <input value={name} onChange={(e) => setName(e.target.value)} style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-.2px", border: "none", outline: "none", background: "none", fontFamily: "inherit", width: "100%", color: "var(--text)" }} />
                <div style={{ fontSize: 12, color: "var(--text-3)" }}>{fields.length} fields · {fields.filter((f) => f.required).length} required · {steps.length} steps</div>
              </div>
              {published ? (
                <span className="chip" style={{ background: "var(--success-soft)", color: "var(--success)" }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)" }} /> Published v{version}
                </span>
              ) : (
                <span className="chip" style={{ background: "var(--surface-3)", color: "var(--text-2)" }}>Draft</span>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 14, flexWrap: "wrap" }}>
              {steps.map((s, i) => (
                <div key={`${s}-${i}`} onClick={() => { setStep(i); setSel(null); }} style={stepTab(i === step)}>
                  <span style={{ opacity: 0.6, fontSize: 10 }}>{i + 1}</span> {s}
                  <span style={{ fontSize: 10, opacity: 0.6 }}>· {fields.filter((f) => (f.step || 0) === i).length}</span>
                </div>
              ))}
              <button type="button" className="btn-ghost" style={{ width: 30, height: 30, padding: 0 }} onClick={() => setSteps((s) => [...s, `Step ${s.length + 1}`])}>+</button>
            </div>
            <div className="card" style={{ padding: 22 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-start" }}>
                {stepFields.map((f) => {
                  const selected = f.id === sel;
                  const meta = FIELD_BY_TYPE[f.type];
                  return (
                    <div
                      key={f.id}
                      draggable
                      onDragStart={() => setDragId(f.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (!dragId || dragId === f.id) return;
                        const arr = [...fields];
                        const di = arr.findIndex((x) => x.id === dragId);
                        const oi = arr.findIndex((x) => x.id === f.id);
                        if (di < 0 || oi < 0) return;
                        const [moved] = arr.splice(di, 1);
                        arr.splice(oi, 0, moved!);
                        push(arr);
                        setDragId(null);
                      }}
                      onClick={() => setSel(f.id)}
                      style={{
                        width: f.width === "third" ? "calc(33.33% - 7px)" : f.width === "half" ? "calc(50% - 5px)" : "100%",
                        border: `1px solid ${selected ? "var(--primary)" : "var(--border)"}`,
                        borderRadius: 9,
                        padding: 12,
                        background: selected ? "var(--primary-soft)" : "var(--surface)",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                        <span style={{ color: "var(--text-3)", cursor: "grab" }}><Pico d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" size={13} /></span>
                        <div style={{ marginLeft: "auto", display: "flex", gap: 3 }}>
                          <button type="button" className="btn-ghost" style={{ width: 22, height: 22, padding: 0, color: "var(--error)" }} onClick={(e) => { e.stopPropagation(); push(fields.filter((x) => x.id !== f.id), { sel: null }); }}>×</button>
                        </div>
                      </div>
                      {f.kind === "divider" || f.type === "divider" ? <div style={{ height: 1, background: "var(--border-strong)" }} /> : null}
                      {f.kind === "heading" || f.type === "heading" ? <div style={{ fontSize: 15, fontWeight: 700 }}>{f.label}</div> : null}
                      {f.kind !== "divider" && f.kind !== "heading" && f.type !== "divider" && f.type !== "heading" ? (
                        <>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
                            <label style={{ fontSize: 12, fontWeight: 600 }}>{f.label}</label>
                            {f.required ? <span style={{ color: "var(--error)" }}>*</span> : null}
                            {f.logic ? <span className="chip" style={{ background: "var(--primary-soft)", color: "var(--primary)", fontSize: 9.5 }}>Conditional</span> : null}
                            <span className="chip" style={{ background: "var(--surface-3)", color: "var(--text-3)", fontSize: 9.5 }}>{meta?.label ?? f.type}</span>
                          </div>
                          {f.kind === "check" ? (
                            <div style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 12.5, color: "var(--text-2)" }}>
                              <span style={{ width: 17, height: 17, border: "1.5px solid var(--border-strong)", borderRadius: 4 }} />
                              {f.placeholder}
                            </div>
                          ) : f.kind === "rating" ? (
                            <div style={{ display: "flex", gap: 5, color: "var(--border-strong)" }}>★★★★★</div>
                          ) : f.kind === "business" ? (
                            <div style={{ height: 38, border: "1px dashed var(--primary-border)", borderRadius: 7, background: "var(--primary-soft)", display: "flex", alignItems: "center", gap: 8, padding: "0 11px", color: "var(--primary)", fontSize: 12, fontWeight: 600 }}>Live · {f.bind}</div>
                          ) : f.kind === "area" ? (
                            <div style={{ height: 56, border: "1px solid var(--border)", borderRadius: 7, background: "var(--surface-2)", padding: "8px 11px", color: "var(--text-3)", fontSize: 12.5 }}>{f.placeholder}</div>
                          ) : f.kind === "select" ? (
                            <div style={{ height: 36, border: "1px solid var(--border)", borderRadius: 7, background: "var(--surface-2)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 11px", color: "var(--text-3)", fontSize: 12.5 }}>{f.placeholder}<span>▾</span></div>
                          ) : f.kind === "paragraph" || f.kind === "image" || f.kind === "spacer" ? (
                            <div style={{ fontSize: 12, color: "var(--text-3)" }}>{f.content || f.placeholder || "Content block"}</div>
                          ) : (
                            <div style={{ height: 36, border: "1px solid var(--border)", borderRadius: 7, background: "var(--surface-2)", display: "flex", alignItems: "center", padding: "0 11px", color: "var(--text-3)", fontSize: 12.5 }}>{f.placeholder}</div>
                          )}
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              <div style={{ border: "1.5px dashed var(--border-strong)", borderRadius: 9, padding: 16, textAlign: "center", color: "var(--text-3)", fontSize: 12, marginTop: 10 }}>
                Drag to reorder · click a field on the left to add it
              </div>
            </div>
          </div>
        </div>

        <div style={{ width: 262, flexShrink: 0, borderLeft: "1px solid var(--border)", background: "var(--surface)", overflowY: "auto", padding: 16 }}>
          <div style={{ marginBottom: 16 }}>
            <label className="label">Linked event</label>
            <select className="field" value={event ?? ""} onChange={(e) => setEvent(e.target.value || null)} style={{ height: 36 }}>
              <option value="">Workspace form</option>
              {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
            </select>
          </div>
          {!current ? (
            <div style={{ textAlign: "center", padding: "30px 12px" }}>
              <div style={{ width: 40, height: 40, borderRadius: 11, background: "var(--surface-3)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 11px", color: "var(--text-3)" }}>
                <Pico d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" size={19} />
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>No field selected</div>
              <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 5, lineHeight: 1.5 }}>Select a field on the canvas to edit its label, validation, logic and placement.</div>
            </div>
          ) : (
            <>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 12 }}>Field settings — {FIELD_BY_TYPE[current.type]?.label ?? current.type}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label className="label">Label</label>
                  <input className="field" style={{ height: 34 }} value={current.label} onChange={(e) => push(fields.map((f) => f.id === current.id ? { ...f, label: e.target.value } : f))} />
                </div>
                <div>
                  <label className="label">Placeholder</label>
                  <input className="field" style={{ height: 34 }} value={current.placeholder} onChange={(e) => push(fields.map((f) => f.id === current.id ? { ...f, placeholder: e.target.value } : f))} />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, fontWeight: 500 }}>Required</span>
                  <Toggle on={current.required} onClick={() => push(fields.map((f) => f.id === current.id ? { ...f, required: !f.required } : f))} />
                </div>
                <div>
                  <label className="label">Field width</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    {(["full", "half", "third"] as FormWidth[]).map((w) => (
                      <span key={w} onClick={() => push(fields.map((f) => f.id === current.id ? { ...f, width: w } : f))} style={chip(current.width === w)}>{w === "full" ? "1/1" : w === "half" ? "1/2" : "1/3"}</span>
                    ))}
                  </div>
                </div>
                {current.bind ? (
                  <div style={{ background: "var(--primary-soft)", border: "1px solid var(--primary-border)", borderRadius: 9, padding: "10px 12px" }}>
                    <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: ".04em", color: "var(--primary)", fontWeight: 700, marginBottom: 3 }}>Data source</div>
                    <div style={{ fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)" }} />
                      {current.bind}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-2)", marginTop: 4, lineHeight: 1.5 }}>Options load live — no manual entry.</div>
                  </div>
                ) : null}
                {(current.kind === "select" || current.kind === "radio") && (
                  <div>
                    <label className="label">Choices</label>
                    <textarea className="field" value={current.choices.join("\n")} onChange={(e) => push(fields.map((f) => f.id === current.id ? { ...f, choices: e.target.value.split("\n").filter(Boolean) } : f))} />
                  </div>
                )}
                <div>
                  <label className="label">Placement — step</label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {steps.map((s, i) => (
                      <span key={s} onClick={() => push(fields.map((f) => f.id === current.id ? { ...f, step: i } : f))} style={chip(current.step === i)}>{s}</span>
                    ))}
                  </div>
                </div>
                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 10 }}>Conditional logic</div>
                  {current.logic ? (
                    <div style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: 11, fontSize: 11.5, lineHeight: 1.6 }}>
                      <span style={{ color: "var(--text-3)" }}>IF </span>
                      <span style={{ fontWeight: 600, color: "var(--primary)" }}>{fields.find((f) => f.id === current.logic?.fieldId)?.label ?? "Field"}</span>
                      {" "}{current.logic.op === "is" ? "is" : "is not"}{" "}
                      <span style={{ fontWeight: 600 }}>{current.logic.value}</span>
                      <br />
                      <span style={{ color: "var(--text-3)" }}>THEN </span>
                      <span style={{ fontWeight: 600, color: "var(--success)" }}>{current.logic.act} this field</span>
                    </div>
                  ) : (
                    <div style={{ fontSize: 11.5, color: "var(--text-3)", lineHeight: 1.5 }}>No rules — this field always shows.</div>
                  )}
                  <button
                    type="button"
                    style={{ width: "100%", marginTop: 10, height: 32, border: "1px dashed var(--border-strong)", borderRadius: 8, background: "none", color: "var(--text-2)", fontSize: 12, fontFamily: "inherit", cursor: "pointer", fontWeight: 500 }}
                    onClick={() => {
                      const other = fields.find((f) => f.id !== current.id);
                      if (!other) { toastMsg("Add another field first"); return; }
                      push(fields.map((f) => f.id === current.id ? { ...f, logic: f.logic ? null : { fieldId: other.id, op: "is", value: other.choices[0] || "VIP", act: "Show" } } : f));
                    }}
                  >
                    {current.logic ? "Remove rule" : "+ Add rule"}
                  </button>
                </div>
                <button type="button" className="btn-ghost" onClick={() => {
                  const copy = { ...current, id: crypto.randomUUID(), label: `${current.label} copy` };
                  const i = fields.findIndex((f) => f.id === current.id);
                  const next = [...fields];
                  next.splice(i + 1, 0, copy);
                  push(next, { sel: copy.id });
                }}>Duplicate field</button>
              </div>
            </>
          )}
        </div>
      </div>

      {toast ? (
        <div style={{ position: "fixed", bottom: 18, right: 18, background: "var(--nav-bg)", color: "#fff", padding: "10px 14px", borderRadius: 10, fontSize: 12.5, fontWeight: 600, zIndex: 80, boxShadow: "var(--sh-lg)" }}>{toast}</div>
      ) : null}

      <EmbedDialog
        open={embed}
        onClose={() => setEmbed(false)}
        title="Embed form"
        subtitle={<>{name} · <span style={{ color: published ? "var(--success)" : "var(--text-3)", fontWeight: 600 }}>{published ? "Published" : "Draft"}</span></>}
        idLabel="Form ID"
        idValue={id ?? "—"}
        slug={slug}
        shortcode={id ? formShortcode(id) : "[event_form id=\"…\"]"}
        directUrl={id ? formDirectPath(id) : "/f/…"}
        embedCode={id ? formEmbedSnippet(id) : ""}
        note="Wherever this shortcode is placed, it renders <strong>this same form</strong> — submissions all flow into one registration pipeline."
      />

      {pubOpen ? (
        <div onClick={() => setPubOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(15,19,25,.45)", backdropFilter: "blur(3px)", zIndex: 190, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div onClick={(e) => e.stopPropagation()} className="card" style={{ width: 400, maxWidth: "100%", borderRadius: 14, padding: 24, boxShadow: "var(--sh-lg)" }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Publish form?</div>
            <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 6, lineHeight: 1.55 }}>
              A new version <span className="mono" style={{ fontWeight: 700, color: "var(--primary)" }}>v{version + 1}</span> will go live. New submissions use this version.
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
              <button type="button" className="btn-ghost" onClick={() => setPubOpen(false)}>Cancel</button>
              <button type="button" className="btn-primary" onClick={confirmPublish} disabled={busy}>Publish v{version + 1}</button>
            </div>
          </div>
        </div>
      ) : null}

      {preview ? (
        <div onClick={() => setPreview(false)} style={{ position: "fixed", inset: 0, background: "rgba(15,19,25,.45)", backdropFilter: "blur(3px)", zIndex: 190, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "40px 24px", overflowY: "auto" }}>
          <div onClick={(e) => e.stopPropagation()} className="card" style={{ width: 560, maxWidth: "100%", borderRadius: 16, overflow: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid var(--border)", background: "var(--surface-2)" }}>
              <span className="chip" style={{ background: "var(--primary-soft)", color: "var(--primary)" }}>Preview</span>
              <button type="button" className="btn-ghost" style={{ width: 28, height: 28, padding: 0 }} onClick={() => setPreview(false)}>×</button>
            </div>
            <div style={{ padding: "24px 26px" }}>
              <FormRuntime
                preview
                form={{
                  id: id ?? "preview",
                  name,
                  steps,
                  fields,
                  event: event ? { id: event, slug: "", tickets, sessions, seats, tables } : null,
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function segBtn(on: boolean): CSSProperties {
  return {
    flex: 1,
    height: 28,
    border: "none",
    borderRadius: 7,
    background: on ? "var(--surface)" : "transparent",
    color: on ? "var(--primary)" : "var(--text-3)",
    fontWeight: on ? 700 : 500,
    fontSize: 11.5,
    fontFamily: "inherit",
    cursor: "pointer",
    boxShadow: on ? "var(--sh-sm)" : "none",
  };
}
function chip(on: boolean): CSSProperties {
  return {
    padding: "5px 10px",
    borderRadius: 20,
    border: `1px solid ${on ? "var(--primary)" : "var(--border)"}`,
    background: on ? "var(--primary-soft)" : "var(--surface-2)",
    color: on ? "var(--primary)" : "var(--text-2)",
    fontSize: 11,
    fontWeight: on ? 700 : 500,
    cursor: "pointer",
    fontFamily: "inherit",
    whiteSpace: "nowrap",
  };
}
const libCard: CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 8,
  padding: "11px 8px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 6,
  cursor: "pointer",
  background: "var(--surface-2)",
  textAlign: "center",
  fontFamily: "inherit",
  color: "inherit",
};
const layerHead: CSSProperties = { padding: "8px 10px", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", gap: 6, alignItems: "center" };
const layerItem: CSSProperties = { padding: "6px 10px 6px 22px", fontSize: 12, cursor: "pointer", display: "flex", gap: 8, alignItems: "center" };
function stepTab(on: boolean): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 10px",
    borderRadius: 8,
    background: on ? "var(--primary-soft)" : "var(--surface)",
    color: on ? "var(--primary)" : "var(--text-2)",
    border: `1px solid ${on ? "var(--primary-border)" : "var(--border)"}`,
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  };
}
