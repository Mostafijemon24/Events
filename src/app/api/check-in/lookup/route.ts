import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { searchCheckInTargets } from "@/lib/checkin";

const ALLOWED: Set<string> = new Set(["OWNER", "EVENT_MANAGER", "CHECKIN_STAFF"]);

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ALLOWED.has(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const url = new URL(req.url);
  const eventId = url.searchParams.get("eventId") || "";
  const q = url.searchParams.get("q") || "";
  const results = await searchCheckInTargets({
    workspaceId: session.user.workspaceId,
    eventId,
    query: q,
  });
  return NextResponse.json({ results });
}
