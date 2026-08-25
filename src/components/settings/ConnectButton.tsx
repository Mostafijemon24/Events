"use client";

import { useRouter } from "next/navigation";

export function ConnectButton({ id, connected }: { id: string; connected: boolean }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={connected ? "btn-ghost" : "btn-primary"}
      onClick={async () => {
        await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ integrationId: id, connected: !connected }),
        });
        router.refresh();
      }}
    >
      {connected ? "Manage" : "Connect"}
    </button>
  );
}
