"use client";

import { useState, type ReactNode } from "react";

export function EmbedDialog({
  open,
  onClose,
  title,
  subtitle,
  idLabel,
  idValue,
  slug,
  shortcode,
  directUrl,
  embedCode,
  note,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: ReactNode;
  idLabel: string;
  idValue: string;
  slug: string;
  shortcode: string;
  directUrl: string;
  embedCode: string;
  note: string;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  if (!open) return null;

  async function copy(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1600);
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,19,25,.45)",
        backdropFilter: "blur(3px)",
        zIndex: 190,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card"
        style={{ width: 480, maxWidth: "100%", borderRadius: 14, boxShadow: "var(--sh-lg)", overflow: "hidden" }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 20px", borderBottom: "1px solid var(--border)" }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{title}</div>
            <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 1 }}>{subtitle}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ width: 28, height: 28, borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text-3)", cursor: "pointer", fontSize: 15 }}
          >
            ×
          </button>
        </div>
        <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 15 }}>
          <div style={{ display: "flex", gap: 20 }}>
            <div>
              <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--text-3)", fontWeight: 700 }}>{idLabel}</div>
              <div className="mono" style={{ fontSize: 13, fontWeight: 600, marginTop: 2, wordBreak: "break-all" }}>{idValue}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--text-3)", fontWeight: 700 }}>Slug</div>
              <div className="mono" style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{slug || "—"}</div>
            </div>
          </div>
          <CopyRow label="Shortcode" value={shortcode} copied={copied === "sc"} onCopy={() => copy(shortcode, "sc")} primary />
          <CopyRow label="Direct URL" value={directUrl} copied={copied === "url"} onCopy={() => copy(directUrl, "url")} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-2)", marginBottom: 6 }}>Embed code</div>
            <div className="mono" style={{ border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface-2)", padding: "10px 12px", fontSize: 11, color: "var(--text-2)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
              {embedCode}
            </div>
            <button type="button" className="btn-ghost" style={{ marginTop: 8 }} onClick={() => copy(embedCode, "code")}>
              {copied === "code" ? "Copied!" : "Copy embed code"}
            </button>
          </div>
          <div style={{ fontSize: 11, color: "var(--text-3)", lineHeight: 1.5, background: "var(--surface-2)", borderRadius: 8, padding: "10px 12px" }} dangerouslySetInnerHTML={{ __html: note }} />
        </div>
      </div>
    </div>
  );
}

function CopyRow({
  label,
  value,
  copied,
  onCopy,
  primary,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
  primary?: boolean;
}) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-2)", marginBottom: 6 }}>{label}</div>
      <div style={{ display: "flex", gap: 8 }}>
        <div className="mono" style={{ flex: 1, height: 38, border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface-2)", display: "flex", alignItems: "center", padding: "0 12px", fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {value}
        </div>
        <button type="button" className={primary ? "btn-primary" : "btn-ghost"} onClick={onCopy}>
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
    </div>
  );
}
