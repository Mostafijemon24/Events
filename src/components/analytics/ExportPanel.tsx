"use client";

export function ExportPanel({
  csv,
  filename,
}: {
  csv: string;
  filename: string;
}) {
  return (
    <div className="card" style={{ padding: 18 }}>
      <div style={{ fontWeight: 600 }}>Export live data</div>
      <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4, marginBottom: 16 }}>
        Downloads the current analytics snapshot as CSV — registrations, attendance, and revenue by event.
      </div>
      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          const blob = new Blob([csv], { type: "text/csv" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = filename;
          a.click();
        }}
      >
        Download CSV
      </button>
    </div>
  );
}
