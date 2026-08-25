"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SendCampaignButton({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [label, setLabel] = useState(status === "SENT" ? "Resend" : "Send");

  return (
    <button
      type="button"
      className="btn-ghost"
      disabled={busy}
      style={{ height: 28, padding: "0 10px", fontSize: 12 }}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        setBusy(true);
        const res = await fetch(`/api/campaigns/${id}/send`, { method: "POST" });
        const data = await res.json();
        setBusy(false);
        setLabel(res.ok ? `Sent ${data.sent}` : "Retry");
        router.refresh();
      }}
    >
      {busy ? "Sending…" : label}
    </button>
  );
}
