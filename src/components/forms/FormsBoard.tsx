"use client";

import Link from "next/link";
import { useState } from "react";
import { Chip, EmptyState } from "@/components/ui";
import { prettyEnum, stChip } from "@/lib/status";
import { Icons } from "@/components/icons";
import { Pico } from "@/components/ui/Pico";
import { FORM_TEMPLATES } from "@/lib/forms/catalog";

type FormCard = {
  id: string;
  name: string;
  status: string;
  eventName: string | null;
  fields: number;
  submissions: number;
};

export function FormsBoard({ forms }: { forms: FormCard[] }) {
  const [tab, setTab] = useState<"all" | "templates" | "archived">("all");
  const live = forms.filter((f) => f.status !== "ARCHIVED");
  const archived = forms.filter((f) => f.status === "ARCHIVED");
  const shown = tab === "archived" ? archived : live;

  return (
    <div className="page">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 2, background: "var(--surface-3)", padding: 3, borderRadius: 9 }}>
          {([["all", "All forms"], ["templates", "Templates"], ["archived", "Archived"]] as const).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              style={{
                height: 30,
                padding: "0 13px",
                borderRadius: 7,
                border: "none",
                cursor: "pointer",
                fontFamily: "inherit",
                fontSize: 12.5,
                fontWeight: 600,
                background: tab === k ? "var(--surface)" : "transparent",
                color: tab === k ? "var(--text)" : "var(--text-2)",
                boxShadow: tab === k ? "var(--sh-sm)" : "none",
              }}
            >{l}</button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <Link href="/forms/new" className="btn-primary">{Icons.plus({ size: 15 })} Create form</Link>
      </div>

      {tab === "templates" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
          {FORM_TEMPLATES.map((t) => (
            <Link key={t.name} href={`/forms/new?template=${encodeURIComponent(t.name)}`} className="card" style={{ padding: "16px 18px", color: "var(--text)" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ width: 34, height: 34, borderRadius: 9, background: "var(--primary-soft)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Pico d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6M8 13h8"]} />
                </span>
                <Chip tone={{ bg: "var(--primary-soft)", fg: "var(--primary)" }}>Template</Chip>
              </div>
              <div style={{ fontWeight: 600, fontSize: 14, marginTop: 12 }}>{t.name}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 2 }}>{t.desc}</div>
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 11.5, color: "var(--text-3)" }}>{t.fields.length} fields</span>
                <span style={{ fontSize: 12, color: "var(--primary)", fontWeight: 600 }}>Use template →</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
          {tab === "all" ? (
            <Link href="/forms/new" className="builder-lib-card" style={{ border: "1.5px dashed var(--border-strong)", borderRadius: "var(--r-lg)", padding: 24, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", minHeight: 170, color: "var(--text-3)" }}>
              {Icons.plus({ size: 28 })}
              <div style={{ fontWeight: 600, marginTop: 10, fontSize: 13 }}>Start from scratch</div>
              <div style={{ fontSize: 11.5, marginTop: 3 }}>Open the drag-and-drop builder</div>
            </Link>
          ) : null}
          {shown.map((f) => (
            <Link key={f.id} href={`/forms/${f.id}`} className="card" style={{ padding: "16px 18px", color: "var(--text)", opacity: tab === "archived" ? 0.85 : 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ width: 34, height: 34, borderRadius: 9, background: "var(--primary-soft)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Pico d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6"]} />
                </span>
                <Chip tone={stChip(f.status)}>{prettyEnum(f.status === "ACTIVE" ? "Published" : f.status)}</Chip>
              </div>
              <div style={{ fontWeight: 600, fontSize: 14, marginTop: 12 }}>{f.name}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 2 }}>{f.fields} fields · {f.eventName ?? "Workspace form"}</div>
              <div style={{ display: "flex", gap: 16, marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                <div><div style={{ fontSize: 10, color: "var(--text-3)" }}>Submissions</div><div className="mono" style={{ fontWeight: 700, fontSize: 15, marginTop: 1 }}>{f.submissions}</div></div>
                <div><div style={{ fontSize: 10, color: "var(--text-3)" }}>Completion</div><div style={{ fontWeight: 700, fontSize: 15, marginTop: 1, color: tab === "archived" ? "var(--text)" : "var(--success)" }}>—</div></div>
              </div>
            </Link>
          ))}
          {!shown.length && tab !== "all" ? <div style={{ gridColumn: "1 / -1" }}><EmptyState title="Nothing here" body="Archived forms will appear in this tab." /></div> : null}
        </div>
      )}
    </div>
  );
}
