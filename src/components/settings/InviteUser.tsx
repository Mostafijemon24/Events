"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icons } from "@/components/icons";

export function InviteUser() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("EVENT_MANAGER");
  const router = useRouter();
  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>{Icons.plus({ size: 15 })} Invite user</button>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(15,19,25,.4)", zIndex: 120, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <form
            onClick={(e) => e.stopPropagation()}
            className="card"
            style={{ width: 420, padding: 22 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/users/invite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, name, role }) });
              setOpen(false);
              router.refresh();
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 14 }}>Invite user</div>
            <label className="label">Name</label>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
            <div style={{ height: 12 }} />
            <label className="label">Email</label>
            <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <div style={{ height: 12 }} />
            <label className="label">Role</label>
            <select className="field" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="OWNER">Owner</option>
              <option value="EVENT_MANAGER">Event Manager</option>
              <option value="MARKETING">Marketing</option>
              <option value="CHECKIN_STAFF">Check-in Staff</option>
              <option value="VIEWER">Viewer</option>
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
              <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn-primary" type="submit">Send invite</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
