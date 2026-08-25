"use client";

import type { ReactNode } from "react";
import type { ChipTone } from "@/lib/status";

export function Chip({
  tone,
  children,
}: {
  tone: ChipTone;
  children: ReactNode;
}) {
  return (
    <span className="chip" style={{ background: tone.bg, color: tone.fg }}>
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div
      className="card"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "64px 24px",
      }}
    >
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 14,
          background: "var(--surface-3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-3)",
          marginBottom: 14,
        }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      </div>
      <div style={{ fontSize: 15, fontWeight: 600 }}>{title}</div>
      <div style={{ fontSize: 12.5, color: "var(--text-3)", marginTop: 5, maxWidth: 320 }}>{body}</div>
      {action ? <div style={{ marginTop: 16 }}>{action}</div> : null}
    </div>
  );
}

export function LoadingBlock({ rows = 4 }: { rows?: number }) {
  return (
    <div className="card" style={{ padding: 18 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skel" style={{ height: 14, marginBottom: 12, width: `${88 - i * 8}%` }} />
      ))}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="card" style={{ padding: 28, borderColor: "var(--error)", background: "var(--error-soft)" }}>
      <div style={{ fontWeight: 700, color: "var(--error)" }}>Something went wrong</div>
      <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 6 }}>{message}</div>
    </div>
  );
}

export function Toggle({ on, onClick }: { on: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={`toggle ${on ? "on" : "off"}`} onClick={onClick} aria-pressed={on}>
      <span className="toggle-knob" />
    </button>
  );
}
