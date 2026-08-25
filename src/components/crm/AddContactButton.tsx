"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icons } from "@/components/icons";

export function AddContactButton() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        {Icons.plus({ size: 15 })} Add contact
      </button>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(15,19,25,.4)", zIndex: 120, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div onClick={(e) => e.stopPropagation()} className="card" style={{ width: 480, overflow: "hidden", boxShadow: "var(--sh-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Add contact</div>
                <div style={{ fontSize: 11.5, color: "var(--text-3)" }}>Create a new person in your audience</div>
              </div>
              <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>×</button>
            </div>
            <form
              style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                await fetch("/api/contacts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, phone }) });
                setBusy(false);
                setOpen(false);
                router.refresh();
              }}
            >
              <div><label className="label">Full name</label><input className="field" value={name} onChange={(e) => setName(e.target.value)} required /></div>
              <div><label className="label">Email</label><input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              <div><label className="label">Phone</label><input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
                <button className="btn-primary" type="submit" disabled={busy}>Save contact</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
