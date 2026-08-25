"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ContactNotes({ id, notes }: { id: string; notes: string }) {
  const [value, setValue] = useState(notes);
  const [tag, setTag] = useState("");
  const [saved, setSaved] = useState(false);
  const router = useRouter();
  return (
    <div className="card" style={{ padding: 18, marginTop: 16 }}>
      <div style={{ fontWeight: 600, marginBottom: 10 }}>Notes & tags</div>
      <textarea className="field" style={{ minHeight: 90 }} value={value} onChange={(e) => setValue(e.target.value)} />
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <input className="field" placeholder="Add tag" value={tag} onChange={(e) => setTag(e.target.value)} />
        <button
          type="button"
          className="btn-primary"
          onClick={async () => {
            await fetch(`/api/contacts/${id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ notes: value, tag: tag || undefined }),
            });
            setTag("");
            setSaved(true);
            router.refresh();
            setTimeout(() => setSaved(false), 1400);
          }}
        >
          Save
        </button>
      </div>
      {saved && <div style={{ color: "var(--success)", fontSize: 12, fontWeight: 600, marginTop: 8 }}>Saved</div>}
    </div>
  );
}
