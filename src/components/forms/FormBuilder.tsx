"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Pico } from "@/components/ui/Pico";
import { Toggle } from "@/components/ui";
import { EmbedDialog } from "@/components/builders/EmbedDialog";
import type { RuntimeTicket } from "@/components/forms/FormRuntime";
import { FIELD_CATALOG, FIELD_CATS, DEFAULT_FORM_STEPS, FIELD_BY_TYPE } from "@/lib/forms/catalog";
import { newCanvasField } from "@/lib/forms/codec";
import type { FormCanvasField, FormWidth } from "@/lib/forms/types";
import { formDirectPath, formEmbedSnippet, formShortcode } from "@/lib/shortcodes";

const DEVICES = [
  { key: "desktop" as const, w: 620, icon: ["M2 4h20v12H2z", "M8 20h8M12 16v4"] },
  { key: "tablet" as const, w: 520, icon: ["M5 2h14v20H5z", "M11 18h2"] },
  { key: "mobile" as const, w: 380, icon: ["M7 2h10v20H7z", "M11 18h2"] },
];

const WIDTHS: { key: FormWidth; label: string }[] = [
  { key: "full", label: "Full" },
  { key: "half", label: "Half" },
  { key: "third", label: "Third" },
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
  events: _events,
  tickets: _tickets,
  sessions: _sessions = [],
  seats: _seats = [],
  tables: _tables = [],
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
  const [overId, setOverId] = useState<string | null>(null);
  const router = useRouter();
  const skipSave = useRef(true);
  const persistRef = useRef<(publish?: boolean) => Promise<boolean>>(async () => false);

  const current = fields.find((f) => f.id === sel) ?? null;
  const library = FIELD_CATALOG.filter((f) => (cat === "All" || f.cat === cat) && (!search || f.label.toLowerCase().includes(search.toLowerCase())));
  const stepFields = fields.filter((f) => (f.step || 0) === step);
  const deviceW = DEVICES.find((d) => d.key === device)?.w ?? 620;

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

  function add(type: string, beforeId?: string) {
    const field = newCanvasField(type, step);
    const arr = [...fields];
    const at = beforeId ? arr.findIndex((x) => x.id === beforeId) : -1;
    if (at >= 0) arr.splice(at, 0, field);
    else arr.push(field);
    push(arr, { sel: field.id });
    toastMsg(`${FIELD_BY_TYPE[type]?.label ?? type} field added`);
  }

  function dropPayload(raw: string, beforeId?: string) {
    if (raw.startsWith("new:")) {
      add(raw.slice(4), beforeId);
      return;
    }
    const moveId = raw.startsWith("move:") ? raw.slice(5) : raw;
    if (!moveId || moveId === beforeId) return;
    const arr = [...fields];
    const di = arr.findIndex((x) => x.id === moveId);
    if (di < 0) return;
    const [moved] = arr.splice(di, 1);
    if (!moved) return;
    moved.step = step;
    if (beforeId) {
      const oi = arr.findIndex((x) => x.id === beforeId);
      arr.splice(oi < 0 ? arr.length : oi, 0, moved);
    } else {
      let last = -1;
      arr.forEach((x, i) => {
        if ((x.step || 0) === step) last = i;
      });
      arr.splice(last + 1, 0, moved);
    }
    push(arr, { sel: moved.id });
  }

  function removeStep(i: number) {
    if (steps.length <= 1) { toastMsg("A form needs at least one step"); return; }
    const target = Math.max(0, i - 1);
    const movedCount = fields.filter((f) => (f.step || 0) === i).length;
    const nextSteps = steps.filter((_, idx) => idx !== i);
    const nextFields = fields.map((f) => {
      const fs = f.step || 0;
      if (fs === i) return { ...f, step: target };
      if (fs > i) return { ...f, step: fs - 1 };
      return f;
    });
    setSteps(nextSteps);
    push(nextFields, { sel: null });
    setStep((prev) => {
      const ns = prev === i ? target : prev > i ? prev - 1 : prev;
      return Math.min(ns, nextSteps.length - 1);
    });
    toastMsg(movedCount ? `Step removed — ${movedCount} field${movedCount > 1 ? "s" : ""} moved to “${nextSteps[target]}”` : "Step removed");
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

  persistRef.current = persist;

  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    const t = setTimeout(() => { void persistRef.current(false); }, 1000);
    return () => clearTimeout(t);
  }, [fields, name, steps, event]);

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

  const wmap = { full: "100%", half: "calc(50% - 5px)", third: "calc(33.333% - 7px)" } as const;

  return (
    <div className="builder-root">
      <div style={{ display: "flex", flex: 1, height: "100%", minHeight: 0 }}>
        <div style={{ width: 238, flexShrink: 0, borderRight: "1px solid var(--border)", background: "var(--surface)", overflowY: "auto", padding: "14px 14px 24px" }}>
          <div style={{ display: "flex", gap: 3, background: "var(--surface-3)", borderRadius: 9, padding: 3, marginBottom: 12 }}>
            {(["elements", "layers"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} style={leftTab(tab === t)}>{t === "elements" ? "Elements" : "Layers"}</button>
            ))}
          </div>
          {tab === "elements" ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 8, height: 34, padding: "0 11px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface-2)", marginBottom: 11 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search fields…" style={{ flex: 1, border: "none", outline: "none", background: "none", fontFamily: "inherit", fontSize: 12, color: "var(--text)" }} />
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 13 }}>
                {FIELD_CATS.map((c) => (
                  <span key={c} onClick={() => setCat(c)} style={catChip(c === cat)}>{c}</span>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {library.map((f) => (
                  <div
                    key={f.type}
                    className="builder-lib-card"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", `new:${f.type}`);
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => add(f.type)}
                    style={libCard}
                  >
                    <span style={{ color: "var(--text-2)" }}><Pico d={f.icon} size={16} /></span>
                    <span style={{ fontSize: 10.5, fontWeight: 500, lineHeight: 1.2 }}>{f.label}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            steps.map((s, i) => (
              <div key={`${s}-${i}`}>
                <div onClick={() => setStep(i)} style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 8px", borderRadius: 7, cursor: "pointer", background: i === step ? "var(--primary-soft)" : "transparent", color: i === step ? "var(--primary)" : "var(--text-2)", fontSize: 11.5, fontWeight: 700 }}>
                  <Pico d="m6 9 6 6 6-6" size={13} />
                  <span style={{ opacity: 0.6, fontSize: 10 }}>{i + 1}</span>
                  {s}
                </div>
                {fields.filter((f) => (f.step || 0) === i).map((f) => (
                  <div key={f.id} onClick={() => { setStep(i); setSel(f.id); }} style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 8px 6px 22px", borderRadius: 7, cursor: "pointer", fontSize: 11.5, background: f.id === sel ? "var(--primary-soft)" : "transparent", color: f.id === sel ? "var(--primary)" : "var(--text-2)", fontWeight: f.id === sel ? 600 : 400 }}>
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: "currentColor", opacity: 0.5 }} />
                    {f.label}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0, overflowY: "auto", background: "var(--bg)", padding: "22px 24px" }}>
          <div style={{ maxWidth: 640, margin: "0 auto 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <button type="button" title="Undo" disabled={!past.length} style={{ ...iconBtn, opacity: past.length ? 1 : 0.4 }} onClick={() => {
                if (!past.length) return;
                const prev = past[past.length - 1]!;
                setFuture((f) => [...f, fields]);
                setPast((p) => p.slice(0, -1));
                setFields(prev);
              }}>
                <Pico d="M3 7v6h6M3 13a9 9 0 1 0 3-7.7L3 8" size={15} />
              </button>
              <button type="button" title="Redo" disabled={!future.length} style={{ ...iconBtn, opacity: future.length ? 1 : 0.4 }} onClick={() => {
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
                  <button key={d.key} type="button" onClick={() => setDevice(d.key)} style={deviceBtn(device === d.key)}>
                    <Pico d={d.icon} size={14} />
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn-ghost" onClick={() => setPreview(true)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></svg>
                Preview
              </button>
              <button type="button" className="btn-ghost" onClick={() => setEmbed(true)} disabled={!id}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m16 18 6-6-6-6M8 6l-6 6 6 6" /></svg>
                Embed
              </button>
              <button type="button" className="btn-primary" onClick={() => setPubOpen(true)}>Publish</button>
            </div>
          </div>

          <div style={{ maxWidth: deviceW, margin: "0 auto", transition: "max-width .25s ease" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-.2px" }}>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-.2px", border: "none", outline: "none", background: "transparent", padding: 0, margin: 0, fontFamily: "inherit", color: "var(--text)", width: "100%", display: "block" }}
                  />
                </div>
                <div style={{ fontSize: 12, color: "var(--text-3)" }}>{fields.length} fields · {fields.filter((f) => f.required).length} required · {steps.length} steps</div>
              </div>
              {published ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 20, background: "var(--success-soft)", color: "var(--success)", fontSize: 11, fontWeight: 700 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)" }} />Published
                </span>
              ) : null}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 14, flexWrap: "wrap" }}>
              {steps.map((s, i) => (
                <div key={`${s}-${i}`} onClick={() => { setStep(i); setSel(null); }} style={stepTab(i === step)}>
                  <span style={{ opacity: 0.6, fontSize: 10 }}>{i + 1}</span>{s}<span style={{ fontSize: 10, opacity: 0.6 }}>· {fields.filter((f) => (f.step || 0) === i).length}</span>
                  {steps.length > 1 ? (
                    <span
                      role="button"
                      title="Delete step"
                      onClick={(e) => { e.stopPropagation(); removeStep(i); }}
                      style={{ marginLeft: 3, display: "inline-flex", alignItems: "center", justifyContent: "center", width: 16, height: 16, borderRadius: 4, color: "var(--text-3)", fontSize: 14, lineHeight: 1, cursor: "pointer" }}
                    >×</span>
                  ) : null}
                </div>
              ))}
              <button type="button" onClick={() => { setSteps((s) => [...s, `Step ${s.length + 1}`]); setStep(steps.length); setSel(null); }} style={{ width: 30, height: 30, borderRadius: 8, border: "1px dashed var(--border-strong)", background: "none", color: "var(--text-3)", cursor: "pointer", fontSize: 15, fontFamily: "inherit" }}>+</button>
            </div>
            <div
              style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--r-lg)", boxShadow: "var(--sh-sm)", padding: 22 }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                dropPayload(e.dataTransfer.getData("text/plain"));
                setDragId(null);
                setOverId(null);
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-start" }}>
                {stepFields.map((f) => {
                  const selected = f.id === sel;
                  const meta = FIELD_BY_TYPE[f.type];
                  const kind = f.kind || meta?.kind || "input";
                  const w = f.width || "full";
                  return (
                    <div
                      key={f.id}
                      draggable
                      onDragStart={(e) => {
                        setDragId(f.id);
                        e.dataTransfer.setData("text/plain", `move:${f.id}`);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (overId !== f.id) setOverId(f.id);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        dropPayload(e.dataTransfer.getData("text/plain") || dragId || "", f.id);
                        setDragId(null);
                        setOverId(null);
                      }}
                      onClick={() => setSel(f.id)}
                      style={{
                        flex: `0 0 ${wmap[w]}`,
                        boxSizing: "border-box",
                        position: "relative",
                        padding: "12px 13px",
                        border: `1px solid ${selected ? "var(--primary)" : "var(--border)"}`,
                        borderRadius: 9,
                        background: selected ? "var(--primary-soft)" : "var(--surface)",
                        cursor: "grab",
                        boxShadow: selected ? "0 0 0 3px var(--primary-soft)" : "none",
                        transition: "border-color .12s",
                        outline: overId === f.id ? "2px dashed var(--primary)" : "none",
                        outlineOffset: 2,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                        <Grip />
                        <div style={{ marginLeft: "auto", display: "flex", gap: 3 }}>
                          <button
                            type="button"
                            title="Delete"
                            onClick={(e) => { e.stopPropagation(); push(fields.filter((x) => x.id !== f.id), { sel: null }); }}
                            style={{ width: 22, height: 22, borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--error)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}
                          >×</button>
                        </div>
                      </div>
                      {kind === "divider" ? <div style={{ height: 1, background: "var(--border-strong)", margin: "2px 0" }} /> : null}
                      {kind === "heading" ? <div style={{ fontSize: 15, fontWeight: 700 }}>{f.label}</div> : null}
                      {kind === "paragraph" ? <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.55 }}>{f.content || f.placeholder || f.label}</div> : null}
                      {kind === "spacer" ? <div style={{ height: 18 }} /> : null}
                      {kind === "image" ? <div style={{ height: 72, borderRadius: 8, background: "repeating-linear-gradient(135deg,var(--surface-3) 0 14px,var(--surface-2) 14px 28px)" }} /> : null}
                      {kind !== "divider" && kind !== "heading" && kind !== "paragraph" && kind !== "spacer" && kind !== "image" ? (
                        <>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
                            <label style={{ fontSize: 12, fontWeight: 600 }}>{f.label}</label>
                            {f.required ? <span style={{ color: "var(--error)" }}>*</span> : null}
                            {f.logic ? <span style={{ fontSize: 9.5, color: "var(--primary)", background: "var(--primary-soft)", padding: "2px 7px", borderRadius: 20, fontWeight: 600 }}>Conditional</span> : null}
                            <span style={{ fontSize: 9.5, color: "var(--text-3)", background: "var(--surface-3)", padding: "2px 7px", borderRadius: 20, fontWeight: 600 }}>{meta?.label ?? f.type}</span>
                          </div>
                          <FieldPreview kind={kind} placeholder={f.placeholder} bind={f.bind} />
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
                  <label style={fieldLbl}>Label</label>
                  <input style={fieldInput} value={current.label} onChange={(e) => push(fields.map((f) => f.id === current.id ? { ...f, label: e.target.value } : f))} />
                </div>
                <div>
                  <label style={fieldLbl}>Placeholder</label>
                  <input style={fieldInput} value={current.placeholder} onChange={(e) => push(fields.map((f) => f.id === current.id ? { ...f, placeholder: e.target.value } : f))} />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, fontWeight: 500 }}>Required</span>
                  <Toggle on={current.required} onClick={() => push(fields.map((f) => f.id === current.id ? { ...f, required: !f.required } : f))} />
                </div>
                <div>
                  <label style={fieldLbl}>Field width</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    {WIDTHS.map((w) => (
                      <span key={w.key} onClick={() => push(fields.map((f) => f.id === current.id ? { ...f, width: w.key } : f))} style={widthOpt((current.width || "full") === w.key)}>{w.label}</span>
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
                    <label style={fieldLbl}>Choices</label>
                    <textarea style={{ ...fieldInput, height: "auto", minHeight: 72, padding: "8px 10px", resize: "vertical" }} value={current.choices.join("\n")} onChange={(e) => push(fields.map((f) => f.id === current.id ? { ...f, choices: e.target.value.split("\n").filter(Boolean) } : f))} />
                  </div>
                )}
                <div>
                  <label style={fieldLbl}>Placement — step</label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {steps.map((s, i) => (
                      <span key={`${s}-${i}`} onClick={() => push(fields.map((f) => f.id === current.id ? { ...f, step: i } : f))} style={stepChip((current.step || 0) === i)}>{i + 1}. {s}</span>
                    ))}
                  </div>
                </div>
                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 10 }}>Conditional logic</div>
                  {current.logic ? (
                    <div style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: 11, fontSize: 11.5, lineHeight: 1.6 }}>
                      <span style={{ color: "var(--text-3)" }}>IF </span>
                      <span style={{ fontWeight: 600, color: "var(--primary)" }}>{fields.find((f) => f.id === current.logic?.fieldId)?.label ?? "Field"}</span>
                      {" "}<span style={{ color: "var(--text-3)" }}>{current.logic.op === "is" ? "is" : "is not"}</span>{" "}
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
          <div onClick={(e) => e.stopPropagation()} style={{ width: 400, maxWidth: "100%", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 24, boxShadow: "var(--sh-lg)" }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Publish form?</div>
            <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 6, lineHeight: 1.55 }}>
              A new version <span className="mono" style={{ fontWeight: 700, color: "var(--primary)" }}>v{version + 1}</span> will go live. New submissions use this version; existing ones keep the version they were submitted with.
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
          <div onClick={(e) => e.stopPropagation()} style={{ width: 560, maxWidth: "100%", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, boxShadow: "var(--sh-lg)", overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid var(--border)", background: "var(--surface-2)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--primary)", background: "var(--primary-soft)", padding: "3px 9px", borderRadius: 20 }}>Preview</span>
                <span style={{ fontSize: 12, color: "var(--text-3)" }}>Step {step + 1} of {steps.length} · {steps[step]}</span>
              </div>
              <button type="button" onClick={() => setPreview(false)} style={{ width: 28, height: 28, borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text-3)", cursor: "pointer", fontSize: 15 }}>×</button>
            </div>
            <div style={{ padding: "24px 26px" }}>
              <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: "-.4px" }}>{name}</div>
              <div style={{ fontSize: 12.5, color: "var(--text-3)", marginTop: 3, marginBottom: 20 }}>Fields marked * are required.</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 15 }}>
                {stepFields.map((f) => {
                  const kind = f.kind || FIELD_BY_TYPE[f.type]?.kind || "input";
                  return (
                    <div key={f.id} style={{ gridColumn: f.width === "full" || !f.width ? "1 / -1" : "auto" }}>
                      {kind === "divider" ? <div style={{ height: 1, background: "var(--border)", margin: "2px 0" }} /> : null}
                      {kind === "heading" ? <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>{f.label}</div> : null}
                      {kind !== "divider" && kind !== "heading" ? (
                        <>
                          <label style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
                            {f.label}
                            {f.required ? <span style={{ color: "var(--error)" }}>*</span> : null}
                            {f.logic ? <span title={`Shown when ${f.logic.op} ${f.logic.value}`} style={{ marginLeft: "auto", fontSize: 9.5, color: "var(--primary)", background: "var(--primary-soft)", padding: "2px 7px", borderRadius: 20, fontWeight: 600 }}>Conditional</span> : null}
                          </label>
                          {kind === "check" ? (
                            <label style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 12.5, color: "var(--text-2)", cursor: "pointer" }}>
                              <span style={{ width: 18, height: 18, border: "1.5px solid var(--border-strong)", borderRadius: 4, flexShrink: 0 }} />
                              {f.placeholder}
                            </label>
                          ) : kind === "rating" ? (
                            <div style={{ display: "flex", gap: 6, fontSize: 22, color: "var(--border-strong)" }}>★★★★★</div>
                          ) : kind === "business" ? (
                            <div style={{ border: "1px dashed var(--primary-border)", borderRadius: 8, background: "var(--primary-soft)", padding: "10px 12px", color: "var(--primary)", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--success)" }} />Live · {f.bind}
                            </div>
                          ) : kind === "area" ? (
                            <textarea placeholder={f.placeholder} readOnly style={{ width: "100%", minHeight: 70, border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface)", padding: "9px 12px", fontSize: 13, color: "var(--text)", fontFamily: "inherit", outline: "none", resize: "vertical" }} />
                          ) : kind === "select" ? (
                            <div style={{ height: 40, border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 12px", color: "var(--text-3)", fontSize: 13 }}>
                              {f.placeholder}<Pico d="m6 9 6 6 6-6" size={14} />
                            </div>
                          ) : (
                            <input placeholder={f.placeholder} readOnly style={{ width: "100%", height: 40, border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface)", padding: "0 12px", fontSize: 13, color: "var(--text)", fontFamily: "inherit", outline: "none" }} />
                          )}
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              <button type="button" className="btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 18 }} onClick={() => { setPreview(false); toastMsg("Preview only — no data submitted"); }}>Continue</button>
              <div style={{ textAlign: "center", fontSize: 11, color: "var(--text-3)", marginTop: 10 }}>This is a preview — nothing is submitted.</div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Grip() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ cursor: "grab", flexShrink: 0 }}>
      <circle cx="9" cy="6" r="1" /><circle cx="15" cy="6" r="1" />
      <circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" />
      <circle cx="9" cy="18" r="1" /><circle cx="15" cy="18" r="1" />
    </svg>
  );
}

function FieldPreview({ kind, placeholder, bind }: { kind: string; placeholder: string; bind?: string | null }) {
  if (kind === "check") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 12.5, color: "var(--text-2)" }}>
        <span style={{ width: 17, height: 17, border: "1.5px solid var(--border-strong)", borderRadius: 4, flexShrink: 0 }} />
        {placeholder}
      </div>
    );
  }
  if (kind === "rating") {
    return <div style={{ display: "flex", gap: 5, color: "var(--border-strong)" }}><span>★</span><span>★</span><span>★</span><span>★</span><span>★</span></div>;
  }
  if (kind === "business") {
    return (
      <div style={{ height: 38, border: "1px dashed var(--primary-border)", borderRadius: 7, background: "var(--primary-soft)", display: "flex", alignItems: "center", gap: 8, padding: "0 11px", color: "var(--primary)", fontSize: 12, fontWeight: 600 }}>
        <Pico d="M13 2 3 14h9l-1 8 10-12h-9z" size={14} />Live · {bind}
      </div>
    );
  }
  if (kind === "area") {
    return <div style={{ height: 56, border: "1px solid var(--border)", borderRadius: 7, background: "var(--surface-2)", padding: "8px 11px", color: "var(--text-3)", fontSize: 12.5 }}>{placeholder}</div>;
  }
  if (kind === "select") {
    return (
      <div style={{ height: 36, border: "1px solid var(--border)", borderRadius: 7, background: "var(--surface-2)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 11px", color: "var(--text-3)", fontSize: 12.5 }}>
        {placeholder}<Pico d="m6 9 6 6 6-6" size={14} />
      </div>
    );
  }
  return <div style={{ height: 36, border: "1px solid var(--border)", borderRadius: 7, background: "var(--surface-2)", display: "flex", alignItems: "center", padding: "0 11px", color: "var(--text-3)", fontSize: 12.5 }}>{placeholder}</div>;
}

function leftTab(on: boolean): CSSProperties {
  return { flex: 1, textAlign: "center", padding: "7px 0", borderRadius: 7, border: "none", background: on ? "var(--surface)" : "transparent", color: on ? "var(--text)" : "var(--text-3)", fontSize: 11.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", boxShadow: on ? "var(--sh-sm)" : "none" };
}
function catChip(on: boolean): CSSProperties {
  return { padding: "5px 10px", borderRadius: 20, border: `1px solid ${on ? "var(--primary)" : "var(--border)"}`, background: on ? "var(--primary-soft)" : "var(--surface-2)", color: on ? "var(--primary)" : "var(--text-2)", fontSize: 11, fontWeight: on ? 700 : 500, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" };
}
function stepTab(on: boolean): CSSProperties {
  return { display: "flex", alignItems: "center", gap: 7, padding: "7px 13px", borderRadius: 9, border: `1px solid ${on ? "var(--primary)" : "var(--border)"}`, background: on ? "var(--primary-soft)" : "var(--surface)", color: on ? "var(--primary)" : "var(--text-2)", fontSize: 12, fontWeight: on ? 700 : 500, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" };
}
function widthOpt(on: boolean): CSSProperties {
  return { flex: 1, textAlign: "center", padding: "7px 0", borderRadius: 7, border: `1px solid ${on ? "var(--primary)" : "var(--border)"}`, background: on ? "var(--primary-soft)" : "var(--surface)", color: on ? "var(--primary)" : "var(--text-2)", fontSize: 11.5, fontWeight: on ? 700 : 500, cursor: "pointer", fontFamily: "inherit" };
}
function stepChip(on: boolean): CSSProperties {
  return { padding: "6px 10px", borderRadius: 7, border: `1px solid ${on ? "var(--primary)" : "var(--border)"}`, background: on ? "var(--primary-soft)" : "var(--surface-2)", color: on ? "var(--primary)" : "var(--text-2)", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", textAlign: "left" };
}
const fieldLbl: CSSProperties = { display: "block", fontSize: 11, color: "var(--text-3)", fontWeight: 500, marginBottom: 5 };
const fieldInput: CSSProperties = { width: "100%", height: 34, border: "1px solid var(--border)", borderRadius: 7, background: "var(--surface)", padding: "0 10px", fontSize: 12.5, color: "var(--text)", fontFamily: "inherit", outline: "none" };
const iconBtn: CSSProperties = { width: 30, height: 30, borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text-2)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };
function deviceBtn(on: boolean): CSSProperties {
  return { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 30, height: 28, borderRadius: 7, border: "none", background: on ? "var(--surface)" : "transparent", color: on ? "var(--primary)" : "var(--text-3)", cursor: "pointer", boxShadow: on ? "var(--sh-sm)" : "none" };
}
const libCard: CSSProperties = { border: "1px solid var(--border)", borderRadius: 8, padding: "11px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, cursor: "pointer", background: "var(--surface-2)", textAlign: "center" };
