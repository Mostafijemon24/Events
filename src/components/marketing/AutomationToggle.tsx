"use client";

import { Chip } from "@/components/ui";
import { prettyEnum, stChip } from "@/lib/status";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AutomationToggle({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [on, setOn] = useState(status === "ACTIVE");

  return (
    <button
      type="button"
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = on ? "PAUSED" : "ACTIVE";
        setOn(!on);
        await fetch("/api/automations", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, status: next }),
        });
        router.refresh();
      }}
      style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
    >
      <Chip tone={stChip(on ? "ACTIVE" : "PAUSED")}>{prettyEnum(on ? "ACTIVE" : "PAUSED")}</Chip>
    </button>
  );
}
