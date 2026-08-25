import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseEventModules } from "@/lib/events/modules";
import type { Prisma } from "@prisma/client";
import { cookies } from "next/headers";

const schema = z.object({ optionId: z.string().min(1) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid vote" }, { status: 400 });
  const cookieStore = await cookies();
  const cookieName = `eai_vote_${id}`;
  if (cookieStore.get(cookieName)?.value) {
    const event = await prisma.event.findFirst({ where: { OR: [{ id }, { slug: id }] } });
    return NextResponse.json({ error: "Already voted", poll: parseEventModules(event?.modules).poll }, { status: 409 });
  }

  const event = await prisma.event.findFirst({ where: { OR: [{ id }, { slug: id }] } });
  if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });
  const modules = parseEventModules(event.modules);
  if (!modules.poll) return NextResponse.json({ error: "Poll not configured" }, { status: 400 });
  const option = modules.poll.options.find((o) => o.id === parsed.data.optionId);
  if (!option) return NextResponse.json({ error: "Unknown option" }, { status: 400 });
  option.votes += 1;
  await prisma.event.update({
    where: { id: event.id },
    data: { modules: modules as Prisma.InputJsonValue },
  });
  const res = NextResponse.json({ poll: modules.poll });
  res.cookies.set(cookieName, "1", { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
  return res;
}
