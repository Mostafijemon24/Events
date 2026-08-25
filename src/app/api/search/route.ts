import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  const workspaceId = session.user.workspaceId;
  if (!q) return NextResponse.json({ results: [] });

  const [events, contacts, pages] = await Promise.all([
    prisma.event.findMany({
      where: { workspaceId, OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] },
      take: 6,
    }),
    prisma.contact.findMany({
      where: { workspaceId, OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] },
      take: 6,
    }),
    prisma.industryPage.findMany({
      where: { workspaceId, OR: [{ label: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] },
      take: 4,
    }),
  ]);

  const results = [
    ...events.map((e) => ({ title: e.name, sub: e.city ?? e.slug, type: "Event", href: `/events/${e.slug}` })),
    ...events.map((e) => ({ title: `${e.name} page`, sub: "Page builder", type: "Page", href: `/events/${e.slug}/page-builder` })),
    ...contacts.map((c) => ({ title: c.name, sub: c.email, type: "Contact", href: `/attendees/${c.id}` })),
    ...pages.map((p) => ({ title: p.label, sub: "Industry template", type: "Page", href: `/templates/${p.slug}` })),
  ];
  return NextResponse.json({ results });
}
