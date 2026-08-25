"use client";

import { ErrorState } from "@/components/ui";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page">
      <ErrorState message={error.message} />
      <button type="button" className="btn-primary" style={{ marginTop: 12 }} onClick={reset}>Try again</button>
    </div>
  );
}
