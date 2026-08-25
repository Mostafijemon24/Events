import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { attemptCheckIn } from "@/lib/checkin";
import type { CheckInMethod } from "@prisma/client";

const ALLOWED: Set<string> = new Set(["OWNER", "EVENT_MANAGER", "CHECKIN_STAFF"]);

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ALLOWED.has(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const result = await attemptCheckIn({
    token: body.token,
    code: body.code,
    raw: body.raw ?? body.code,
    eventId: body.eventId,
    method: (body.method as CheckInMethod) || "STAFF",
    lat: typeof body.lat === "number" ? body.lat : undefined,
    lng: typeof body.lng === "number" ? body.lng : undefined,
    staffUserId: session.user.id,
  });
  return NextResponse.json(result);
}
