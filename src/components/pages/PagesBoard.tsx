"use client";

import Link from "next/link";
import { Chip, EmptyState } from "@/components/ui";
import { eventStatusChip } from "@/lib/status";
import { Icons } from "@/components/icons";

type PageEvent = {
  id: string;
  slug: string;
  name: string;
  location: string;
  date: string;
  status: string;
  statusKey: string;
  published: boolean;
  forms: number;
  accent: string;
};

export function PagesBoard({ events }: { events: PageEvent[] }) {
  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 18, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-.4px" }}>Page builder</div>
          <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 4, maxWidth: 540 }}>
            Assemble each event’s public page from widgets, then publish. Forms, tickets and seating stay bound to the live event.
          </div>
        </div>
        <Link href="/events/new" className="btn-ghost">
          {Icons.plus({ size: 15 })} New event
        </Link>
      </div>

      {!events.length ? (
        <EmptyState
          title="No events yet"
          body="Create an event first. Its public page is edited here — this is not a second page builder."
          action={<Link href="/events/new" className="btn-primary">Create event</Link>}
        />
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ color: "var(--text-3)", textAlign: "left", background: "var(--surface-2)" }}>
                <th className="th">Event</th>
                <th className="th">Date</th>
                <th className="th">Status</th>
                <th className="th">Page</th>
                <th className="th">Forms</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "11px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ width: 8, height: 32, borderRadius: 3, background: e.accent || "var(--primary)", flexShrink: 0 }} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{e.name}</div>
                        <div style={{ fontSize: 11.5, color: "var(--text-3)" }}>{e.location || "—"}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "11px 14px", color: "var(--text-2)" }} className="mono">{e.date}</td>
                  <td style={{ padding: "11px 14px" }}><Chip tone={eventStatusChip(e.statusKey)}>{e.status}</Chip></td>
                  <td style={{ padding: "11px 14px" }}>
                    {e.published ? (
                      <Chip tone={{ bg: "var(--success-soft)", fg: "var(--success)" }}>Published</Chip>
                    ) : (
                      <Chip tone={eventStatusChip("DRAFT")}>Draft</Chip>
                    )}
                  </td>
                  <td style={{ padding: "11px 14px" }} className="mono">{e.forms}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                    <Link href={`/e/${e.slug}`} className="btn-ghost" style={{ height: 30, fontSize: 12 }} target="_blank">
                      Public
                    </Link>
                    <Link href={`/events/${e.slug}/page-builder`} className="btn-primary" style={{ height: 30, fontSize: 12, marginLeft: 6 }}>
                      Open builder
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
