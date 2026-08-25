"use client";

import { toggleEventTask } from "@/app/(app)/events/actions";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function EventTaskList({
  tasks,
}: {
  tasks: { id: string; title: string; dueLabel: string; done: boolean }[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>Tasks</div>
      {tasks.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-3)" }}>No tasks yet.</div>}
      {tasks.map((t) => (
        <button
          key={t.id}
          type="button"
          disabled={pending === t.id}
          onClick={async () => {
            setPending(t.id);
            await toggleEventTask(t.id);
            router.refresh();
            setPending(null);
          }}
          style={{
            display: "flex",
            gap: 10,
            width: "100%",
            padding: "8px 0",
            border: "none",
            borderBottom: "1px solid var(--border)",
            background: "transparent",
            cursor: "pointer",
            textAlign: "left",
            fontFamily: "inherit",
            opacity: pending === t.id ? 0.6 : 1,
          }}
        >
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: 5,
              flexShrink: 0,
              marginTop: 1,
              border: t.done ? "none" : "1.5px solid var(--border-strong)",
              background: t.done ? "var(--success)" : "transparent",
            }}
          />
          <div>
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                textDecoration: t.done ? "line-through" : undefined,
                color: t.done ? "var(--text-3)" : "var(--text)",
              }}
            >
              {t.title}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-3)" }}>{t.dueLabel}</div>
          </div>
        </button>
      ))}
    </div>
  );
}
