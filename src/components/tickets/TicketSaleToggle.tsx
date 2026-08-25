"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Chip } from "@/components/ui";
import { stChip } from "@/lib/status";

export function TicketSaleToggle({ id, onSale }: { id: string; onSale: boolean }) {
  const [on, setOn] = useState(onSale);
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        const next = !on;
        setOn(next);
        await fetch(`/api/tickets/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ onSale: next }),
        });
        router.refresh();
      }}
      style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
    >
      <Chip tone={stChip(on ? "Active" : "Paused")}>{on ? "On sale" : "Paused"}</Chip>
    </button>
  );
}
