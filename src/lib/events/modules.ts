export type SeatCell = { id: string; label: string; taken: boolean };
export type PollOption = { id: string; label: string; votes: number };
export type EventRoom = { id: string; name: string; details: string; priceLabel: string; remain: number };

export type EventModules = {
  seating?: { rows: number; seatsPerRow: number; taken: string[] };
  tables?: { count: number; seatsPerTable: number; taken: string[] };
  poll?: { question: string; options: PollOption[] };
  rooms?: EventRoom[];
};

function asObject(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw as Record<string, unknown>;
  return null;
}

function asStringArray(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.map(String).filter(Boolean) : [];
}

export function parseEventModules(raw: unknown): EventModules {
  const obj = asObject(raw);
  if (!obj) return {};
  const seating = asObject(obj.seating);
  const tables = asObject(obj.tables);
  const poll = asObject(obj.poll);
  const rooms = Array.isArray(obj.rooms) ? obj.rooms : [];
  return {
    seating: seating
      ? {
          rows: Math.max(0, Number(seating.rows) || 0),
          seatsPerRow: Math.max(0, Number(seating.seatsPerRow) || 0),
          taken: asStringArray(seating.taken),
        }
      : undefined,
    tables: tables
      ? {
          count: Math.max(0, Number(tables.count) || 0),
          seatsPerTable: Math.max(0, Number(tables.seatsPerTable) || 0),
          taken: asStringArray(tables.taken),
        }
      : undefined,
    poll: poll && typeof poll.question === "string"
      ? {
          question: poll.question,
          options: (Array.isArray(poll.options) ? poll.options : [])
            .map((o) => {
              const row = asObject(o);
              if (!row || typeof row.label !== "string") return null;
              return {
                id: String(row.id || crypto.randomUUID()),
                label: row.label,
                votes: Math.max(0, Number(row.votes) || 0),
              };
            })
            .filter((o): o is PollOption => !!o),
        }
      : undefined,
    rooms: rooms
      .map((r) => {
        const row = asObject(r);
        if (!row || typeof row.name !== "string") return null;
        return {
          id: String(row.id || crypto.randomUUID()),
          name: row.name,
          details: typeof row.details === "string" ? row.details : "",
          priceLabel: typeof row.priceLabel === "string" ? row.priceLabel : "",
          remain: Math.max(0, Number(row.remain) || 0),
        };
      })
      .filter((r): r is EventRoom => !!r),
  };
}

export function seatingCells(modules: EventModules): SeatCell[] {
  const seating = modules.seating;
  if (!seating?.rows || !seating.seatsPerRow) return [];
  const taken = new Set(seating.taken);
  const cells: SeatCell[] = [];
  for (let r = 0; r < seating.rows; r++) {
    const row = String.fromCharCode(65 + (r % 26)) + (r >= 26 ? String(Math.floor(r / 26)) : "");
    for (let s = 1; s <= seating.seatsPerRow; s++) {
      const id = `${row}${s}`;
      cells.push({ id, label: id, taken: taken.has(id) });
    }
  }
  return cells;
}

export function tableCells(modules: EventModules): SeatCell[] {
  const tables = modules.tables;
  if (!tables?.count) return [];
  const taken = new Set(tables.taken);
  return Array.from({ length: tables.count }, (_, i) => {
    const id = `T${i + 1}`;
    return { id, label: `Table ${i + 1}${tables.seatsPerTable ? ` · ${tables.seatsPerTable} seats` : ""}`, taken: taken.has(id) };
  });
}

export function mergeModules(current: EventModules, incoming: EventModules): EventModules {
  const next: EventModules = { ...current };
  if (incoming.seating) {
    const valid = new Set(seatingCells({ seating: { ...incoming.seating, taken: [] } }).map((c) => c.id));
    next.seating = {
      ...incoming.seating,
      taken: (current.seating?.taken ?? []).filter((id) => valid.has(id)),
    };
  }
  if (incoming.tables) {
    const valid = new Set(tableCells({ tables: { ...incoming.tables, taken: [] } }).map((c) => c.id));
    next.tables = {
      ...incoming.tables,
      taken: (current.tables?.taken ?? []).filter((id) => valid.has(id)),
    };
  }
  if (incoming.poll) {
    const votes = new Map((current.poll?.options ?? []).map((o) => [o.id, o.votes]));
    next.poll = {
      question: incoming.poll.question,
      options: incoming.poll.options.map((o) => ({ ...o, votes: votes.get(o.id) ?? o.votes ?? 0 })),
    };
  }
  if (incoming.rooms) next.rooms = incoming.rooms;
  return next;
}
