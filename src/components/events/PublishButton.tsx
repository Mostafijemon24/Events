"use client";

import { publishEvent } from "@/app/(app)/events/actions";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function PublishButton({ eventId, status }: { eventId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const live = status === "LIVE" || status === "ENDED" || status === "CANCELLED";
  const label = status === "DRAFT" || status === "PUBLISHED" ? "Publish" : status === "REGISTRATION_OPEN" ? "Go live" : "Live";

  return (
    <button
      type="button"
      className="btn-primary"
      disabled={busy || live}
      onClick={async () => {
        setBusy(true);
        await publishEvent(eventId);
        router.refresh();
        setBusy(false);
      }}
    >
      {busy ? "Updating…" : label}
    </button>
  );
}
