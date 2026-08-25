"use client";

import { updateEventSettings } from "@/app/(app)/events/actions";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function EventSettingsForm({
  event,
}: {
  event: {
    id: string;
    name: string;
    description: string;
    organizer: string;
    venueName: string | null;
    venueAddress: string | null;
    city: string | null;
    timezone: string;
    capacity: number;
    virtual: boolean;
  };
}) {
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  return (
    <form
      className="card"
      style={{ padding: 22, maxWidth: 720 }}
      action={async (fd) => {
        await updateEventSettings(fd);
        setSaved(true);
        router.refresh();
        setTimeout(() => setSaved(false), 1600);
      }}
    >
      <input type="hidden" name="id" value={event.id} />
      <div style={{ fontWeight: 600, marginBottom: 16 }}>Event settings</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={{ gridColumn: "span 2" }}>
          <label className="label">Event name</label>
          <input className="field" name="name" defaultValue={event.name} />
        </div>
        <div>
          <label className="label">Organizer</label>
          <input className="field" name="organizer" defaultValue={event.organizer} />
        </div>
        <div>
          <label className="label">Timezone</label>
          <input className="field" name="timezone" defaultValue={event.timezone} />
        </div>
        <div>
          <label className="label">Venue</label>
          <input className="field" name="venueName" defaultValue={event.venueName ?? ""} />
        </div>
        <div>
          <label className="label">City</label>
          <input className="field" name="city" defaultValue={event.city ?? ""} />
        </div>
        <div style={{ gridColumn: "span 2" }}>
          <label className="label">Address</label>
          <input className="field" name="venueAddress" defaultValue={event.venueAddress ?? ""} />
        </div>
        <div>
          <label className="label">Capacity</label>
          <input className="field" name="capacity" type="number" defaultValue={event.capacity} />
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 22, fontSize: 12.5, fontWeight: 600 }}>
          <input type="checkbox" name="virtual" defaultChecked={event.virtual} />
          Virtual / hybrid event
        </label>
        <div style={{ gridColumn: "span 2" }}>
          <label className="label">Description</label>
          <textarea className="field" name="description" defaultValue={event.description} style={{ minHeight: 90 }} />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16, gap: 10, alignItems: "center" }}>
        {saved && <span style={{ color: "var(--success)", fontSize: 12.5, fontWeight: 600 }}>Saved</span>}
        <button type="submit" className="btn-primary">Save changes</button>
      </div>
    </form>
  );
}
