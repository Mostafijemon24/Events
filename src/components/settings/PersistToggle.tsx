"use client";

import { useRouter } from "next/navigation";
import { Toggle } from "@/components/ui";

export function PersistToggle({
  on,
  payload,
}: {
  on: boolean;
  payload: Record<string, unknown>;
}) {
  const router = useRouter();
  return (
    <Toggle
      on={on}
      onClick={async () => {
        await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        router.refresh();
      }}
    />
  );
}
