"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icons } from "@/components/icons";

const RANGES = ["Today", "Last 7 days", "Last 30 days", "Last 90 days", "Year to date", "All time"];

export function DashboardControls({ range }: { range: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <div style={{ display: "flex", gap: 9 }}>
      <div style={{ position: "relative" }}>
        <button type="button" className="btn-ghost" onClick={() => setOpen((v) => !v)} style={{ borderColor: open ? "var(--primary)" : undefined, color: open ? "var(--primary)" : undefined }}>
          {Icons.events({ size: 15 })}
          {range}
          {Icons.chevronDown({ size: 13, style: { marginLeft: 2 } })}
        </button>
        {open && (
          <>
            <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 55 }} />
            <div className="card" style={{ position: "absolute", top: 42, right: 0, minWidth: 180, padding: 5, zIndex: 56, boxShadow: "var(--sh-lg)" }}>
              {RANGES.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    router.push(`/?range=${encodeURIComponent(o)}`);
                  }}
                  style={{
                    display: "flex",
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 7,
                    border: "none",
                    background: range === o ? "var(--primary-soft)" : "transparent",
                    color: range === o ? "var(--primary)" : "var(--text)",
                    fontSize: 12.5,
                    fontWeight: range === o ? 600 : 500,
                    fontFamily: "inherit",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  {o}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <Link href="/events/new" className="btn-primary">
        {Icons.plus({ size: 15 })}
        Create Event
      </Link>
    </div>
  );
}
