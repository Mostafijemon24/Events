"use client";

import type { ReactNode } from "react";
import { Icons } from "@/components/icons";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", background: "var(--bg)" }}>
      <div
        style={{
          width: 420,
          flexShrink: 0,
          background: "var(--nav-bg)",
          color: "#fff",
          padding: 40,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: "linear-gradient(135deg,#ff8534,#e65c00)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {Icons.lightning({ size: 18 })}
            </div>
            <span style={{ fontWeight: 700, fontSize: 16 }}>
              Events<span style={{ color: "#ff9d5c" }}> AI</span>
            </span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-.6px", marginTop: 48, lineHeight: 1.15 }}>
            Event intelligence for teams that run the room.
          </div>
          <div style={{ color: "var(--nav-text)", marginTop: 14, lineHeight: 1.55 }}>
            Registrations, payments, check-in, campaigns and analytics — one live workspace.
          </div>
        </div>
        <div style={{ fontSize: 11, color: "#5b6472" }}>v3.2 · Production</div>
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 32 }}>
        {children}
      </div>
    </div>
  );
}
