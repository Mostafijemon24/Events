"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { FormCanvasField } from "@/lib/forms/types";
import { fieldVisible } from "@/lib/forms/codec";
import { money } from "@/lib/format";

export type RuntimeTicket = { id: string; name: string; priceCents: number; remain: number };
export type RuntimeChoice = { id: string; label: string; taken?: boolean; startsAt?: string };

export type RuntimeForm = {
  id: string;
  name: string;
  slug?: string | null;
  steps: string[];
  fields: FormCanvasField[];
  publishedVersion?: number;
  event?: {
    id: string;
    slug: string;
    tickets: RuntimeTicket[];
    sessions?: RuntimeChoice[];
    seats?: RuntimeChoice[];
    tables?: RuntimeChoice[];
  } | null;
};

export function FormRuntime({
  form,
  preview = false,
  compact = false,
}: {
  form: RuntimeForm;
  preview?: boolean;
  compact?: boolean;
}) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [qty, setQty] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const router = useRouter();

  const steps = form.steps.length ? form.steps : ["Form"];
  const tickets = form.event?.tickets ?? [];
  const stepFields = form.fields.filter((f) => (f.step || 0) === step);
  const visible = stepFields.filter((f) => fieldVisible(f, values, form.fields));
  const cart = tickets.filter((t) => (qty[t.id] || 0) > 0);
  const subtotal = cart.reduce((s, t) => s + t.priceCents * (qty[t.id] || 0), 0);

  const last = step >= steps.length - 1;

  const ticketAnswer = useMemo(() => {
    const ticketField = form.fields.find((f) => f.type === "ticket");
    if (!ticketField) return null;
    const items = cart.map((t) => ({ ticketTypeId: t.id, quantity: qty[t.id] }));
    return { fieldId: ticketField.id, items };
  }, [form.fields, cart, qty]);

  async function submit() {
    setError("");
    for (const field of visible) {
      if (!field.required) continue;
      if (["heading", "divider", "spacer", "paragraph", "image", "payment"].includes(field.type) || field.kind === "heading" || field.kind === "divider") continue;
      if (field.type === "ticket") {
        if (!cart.length) {
          setError("Select a ticket to continue.");
          return;
        }
        continue;
      }
      const v = values[field.id];
      if (v == null || v === "" || v === false) {
        setError(`${field.label} is required.`);
        return;
      }
    }
    if (!last) {
      setStep((s) => s + 1);
      return;
    }
    if (preview) return;
    setBusy(true);
    const answers = { ...values };
    if (ticketAnswer) answers[ticketAnswer.fieldId] = ticketAnswer.items[0]?.ticketTypeId ?? "";
    const res = await fetch(`/api/runtime/forms/${form.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        answers,
        items: ticketAnswer?.items,
        promoCode: String(values[form.fields.find((f) => f.type === "promo")?.id ?? ""] ?? ""),
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not submit");
      return;
    }
    if (data.url) {
      window.location.assign(data.url);
      return;
    }
    if (data.code && form.event?.slug) {
      const q = new URLSearchParams();
      if (data.qrToken) q.set("token", data.qrToken);
      q.set("code", data.code);
      router.push(`/e/${form.event.slug}/confirm?${q.toString()}`);
      return;
    }
    setDone("Thanks — your response was recorded.");
  }

  if (done) {
    return (
      <div className="card" style={{ padding: 28, textAlign: "center" }}>
        <div style={{ fontSize: 18, fontWeight: 800 }}>{done}</div>
        <div style={{ fontSize: 12.5, color: "var(--text-3)", marginTop: 6 }}>No further action is needed.</div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      style={{ display: "flex", flexDirection: "column", gap: 14 }}
    >
      {!compact && (
        <>
          <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: "-.4px" }}>{form.name}</div>
          <div style={{ fontSize: 12.5, color: "var(--text-3)", marginTop: -8 }}>
            {preview ? "Preview — nothing is submitted." : "Fields marked * are required."}
            {steps.length > 1 ? ` · Step ${step + 1} of ${steps.length} · ${steps[step]}` : null}
          </div>
        </>
      )}
      {steps.length > 1 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {steps.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(i)}
              className={i === step ? "btn-primary" : "btn-ghost"}
              style={{ height: 30, fontSize: 12 }}
            >
              {i + 1}. {s}
            </button>
          ))}
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {visible.map((f) => (
          <div key={f.id} style={{ width: f.width === "third" ? "calc(33.33% - 8px)" : f.width === "half" ? "calc(50% - 6px)" : "100%", minWidth: f.width === "full" ? "100%" : 140 }}>
            <FieldControl
              field={f}
              value={values[f.id]}
              onChange={(v) => setValues((s) => ({ ...s, [f.id]: v }))}
              tickets={tickets}
              qty={qty}
              setQty={setQty}
              subtotal={subtotal}
              seats={form.event?.seats ?? []}
              tables={form.event?.tables ?? []}
              sessions={form.event?.sessions ?? []}
            />
          </div>
        ))}
      </div>
      {error ? <div style={{ color: "var(--error)", fontSize: 12 }}>{error}</div> : null}
      <button type="submit" className="btn-primary-full" disabled={busy}>
        {busy ? "Working…" : preview ? (last ? "Continue (preview)" : "Continue") : last ? "Submit" : "Continue"}
      </button>
    </form>
  );
}

function FieldControl({
  field,
  value,
  onChange,
  tickets,
  qty,
  setQty,
  subtotal,
  seats,
  tables,
  sessions,
}: {
  field: FormCanvasField;
  value: unknown;
  onChange: (v: unknown) => void;
  tickets: RuntimeTicket[];
  qty: Record<string, number>;
  setQty: (fn: (q: Record<string, number>) => Record<string, number>) => void;
  subtotal: number;
  seats: RuntimeChoice[];
  tables: RuntimeChoice[];
  sessions: RuntimeChoice[];
}) {
  if (field.kind === "divider" || field.type === "divider") {
    return <div style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />;
  }
  if (field.kind === "spacer" || field.type === "spacer") {
    return <div style={{ height: 18 }} />;
  }
  if (field.kind === "heading" || field.type === "heading") {
    return <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>{field.label}</div>;
  }
  if (field.kind === "paragraph" || field.type === "paragraph") {
    return <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.55 }}>{field.content || field.placeholder || field.label}</div>;
  }
  if (field.type === "image") {
    return <div style={{ height: 120, borderRadius: 10, background: "repeating-linear-gradient(135deg,var(--surface-3) 0 14px,var(--surface-2) 14px 28px)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-3)", fontSize: 11 }}>Image</div>;
  }

  const label = (
    <label className="label" style={{ display: "flex", gap: 5, alignItems: "center" }}>
      {field.label}
      {field.required ? <span style={{ color: "var(--error)" }}>*</span> : null}
    </label>
  );

  if (field.type === "ticket") {
    if (!tickets.length) {
      return (
        <div>
          {label}
          <div style={{ fontSize: 12.5, color: "var(--text-3)", padding: 12, border: "1px dashed var(--border-strong)", borderRadius: 8 }}>No tickets are on sale for this event yet.</div>
        </div>
      );
    }
    return (
      <div>
        {label}
        {tickets.map((t) => (
          <div key={t.id} className="card" style={{ padding: 12, marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{t.name}</div>
              <div className="mono" style={{ fontSize: 12, color: "var(--text-2)" }}>{t.priceCents === 0 ? "Free" : money(t.priceCents)}</div>
            </div>
            {t.remain > 0 ? (
              qty[t.id] ? (
                <div style={{ display: "flex", alignItems: "center", border: "1px solid var(--primary)", borderRadius: 9, height: 32 }}>
                  <button type="button" onClick={() => setQty((q) => ({ ...q, [t.id]: Math.max(0, (q[t.id] || 0) - 1) }))} style={{ width: 30, border: "none", background: "none", color: "var(--primary)" }}>−</button>
                  <span className="mono" style={{ minWidth: 22, textAlign: "center", fontWeight: 700 }}>{qty[t.id]}</span>
                  <button type="button" onClick={() => setQty((q) => ({ ...q, [t.id]: Math.min(t.remain, (q[t.id] || 0) + 1) }))} style={{ width: 30, border: "none", background: "none", color: "var(--primary)" }}>+</button>
                </div>
              ) : (
                <button type="button" className="btn-primary" style={{ height: 32 }} onClick={() => { setQty((q) => ({ ...q, [t.id]: 1 })); onChange(t.id); }}>Add</button>
              )
            ) : (
              <span className="chip" style={{ background: "var(--surface-3)" }}>Sold out</span>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (field.type === "payment") {
    return (
      <div>
        {label}
        <div style={{ border: "1px dashed var(--primary-border)", borderRadius: 8, background: "var(--primary-soft)", padding: "10px 12px", color: "var(--primary)", fontSize: 12, fontWeight: 600 }}>
          {subtotal > 0 ? `Order total ${money(subtotal)} · charged on submit` : "Select tickets to see payment total"}
        </div>
      </div>
    );
  }

  if (field.type === "seat" || field.type === "table" || field.type === "session") {
    const options = field.type === "seat" ? seats : field.type === "table" ? tables : sessions;
    if (!options.length) {
      return (
        <div>
          {label}
          <div style={{ fontSize: 12.5, color: "var(--text-3)", padding: 12, border: "1px dashed var(--border-strong)", borderRadius: 8 }}>
            {field.type === "session"
              ? "Add agenda sessions on this event to offer a session picker."
              : `Set up ${field.type === "seat" ? "seating" : "tables"} in the page builder Data tab.`}
          </div>
        </div>
      );
    }
    return (
      <div>
        {label}
        <select className="field" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.placeholder || "Select…"}</option>
          {options.map((c) => (
            <option key={c.id} value={c.id} disabled={!!c.taken}>
              {c.startsAt ? `${c.startsAt} · ${c.label}` : c.label}{c.taken ? " (taken)" : ""}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (field.kind === "check" || field.type === "checkbox" || field.type === "consent") {
    return (
      <label style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 12.5, color: "var(--text-2)", cursor: "pointer" }}>
        <input type="checkbox" name={field.id} checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        {field.label}
      </label>
    );
  }

  if (field.kind === "rating") {
    const n = Number(value || 0);
    return (
      <div>
        {label}
        <div style={{ display: "flex", gap: 6, fontSize: 22, cursor: "pointer" }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <span key={i} onClick={() => onChange(i)} style={{ color: i <= n ? "var(--primary)" : "var(--border-strong)" }}>★</span>
          ))}
        </div>
      </div>
    );
  }

  if (field.kind === "area" || field.type === "textarea") {
    return (
      <div>
        {label}
        <textarea className="field" placeholder={field.placeholder} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }

  if (field.kind === "select" || field.type === "dropdown" || field.type === "select" || field.type === "country" || field.type === "multiselect") {
    return (
      <div>
        {label}
        <select className="field" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.placeholder || "Select…"}</option>
          {field.choices.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
    );
  }

  if (field.kind === "radio") {
    return (
      <div>
        {label}
        {field.choices.map((c) => (
          <label key={c} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12.5, marginBottom: 6 }}>
            <input type="radio" name={field.id} checked={value === c} onChange={() => onChange(c)} />
            {c}
          </label>
        ))}
      </div>
    );
  }

  if (field.kind === "file") {
    return (
      <div>
        {label}
        <input className="field" type="file" onChange={(e) => onChange(e.target.files?.[0]?.name ?? "")} />
      </div>
    );
  }

  return (
    <div>
      {label}
      <input
        className="field"
        type={field.type === "email" ? "email" : field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "time" ? "time" : "text"}
        placeholder={field.placeholder}
        value={String(value ?? "")}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
