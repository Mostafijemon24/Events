"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Icons } from "@/components/icons";

export function AuditFilters({
  q,
  users,
  actions,
  resources,
}: {
  q: string;
  users: string[];
  actions: string[];
  resources: string[];
}) {
  const router = useRouter();
  const sp = useSearchParams();
  function set(key: string, value: string) {
    const n = new URLSearchParams(sp.toString());
    n.set(key, value);
    router.push(`/audit?${n.toString()}`);
  }
  return (
    <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, height: 36, padding: "0 12px", borderRadius: 9, border: "1px solid var(--border)", background: "var(--surface)", minWidth: 240, flex: 1, maxWidth: 340 }}>
        {Icons.search({ size: 15, style: { color: "var(--text-3)" } })}
        <input
          defaultValue={q}
          placeholder="Search audit log…"
          onKeyDown={(e) => {
            if (e.key === "Enter") set("q", (e.target as HTMLInputElement).value);
          }}
          style={{ flex: 1, border: "none", outline: "none", background: "none", fontFamily: "inherit" }}
        />
      </div>
      <select className="field" style={{ width: "auto", height: 36 }} defaultValue={sp.get("user") ?? "All users"} onChange={(e) => set("user", e.target.value)}>
        <option>All users</option>
        {users.map((u) => <option key={u}>{u}</option>)}
      </select>
      <select className="field" style={{ width: "auto", height: 36 }} defaultValue={sp.get("action") ?? "All actions"} onChange={(e) => set("action", e.target.value)}>
        <option>All actions</option>
        {actions.map((u) => <option key={u}>{u}</option>)}
      </select>
      <select className="field" style={{ width: "auto", height: 36 }} defaultValue={sp.get("resource") ?? "All resources"} onChange={(e) => set("resource", e.target.value)}>
        <option>All resources</option>
        {resources.map((u) => <option key={u}>{u}</option>)}
      </select>
    </div>
  );
}
