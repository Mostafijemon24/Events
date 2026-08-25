import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { parsePageSchema, DEFAULT_PAGE_BLOCKS } from "@/lib/pages/catalog";
import { mergeModules, parseEventModules } from "@/lib/events/modules";
import type { Prisma } from "@prisma/client";

const schema = z.object({
  pageSchema: z.array(z.object({
    id: z.string(),
    key: z.string(),
    hidden: z.boolean().optional(),
    heading: z.string().optional(),
    text: z.string().optional(),
    formId: z.string().nullable().optional(),
    cta: z.string().optional(),
    showHeading: z.boolean().optional(),
    width: z.enum(["contained", "full"]).optional(),
    visibleDesktop: z.boolean().optional(),
    visibleTablet: z.boolean().optional(),
    visibleMobile: z.boolean().optional(),
  })),
  publish: z.boolean().optional(),
  modules: z.record(z.string(), z.unknown()).optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.workspaceId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid page schema" }, { status: 400 });
  const event = await prisma.event.findFirst({ where: { id, workspaceId: session.user.workspaceId } });
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const blocks = parsePageSchema(parsed.data.pageSchema) ?? DEFAULT_PAGE_BLOCKS;
  const modules = parsed.data.modules
    ? mergeModules(parseEventModules(event.modules), parseEventModules(parsed.data.modules))
    : parseEventModules(event.modules);
  const updated = await prisma.event.update({
    where: { id },
    data: {
      pageDraft: blocks,
      ...(parsed.data.publish ? { pageSchema: blocks, pagePublished: true } : {}),
      modules: modules as Prisma.InputJsonValue,
    },
  });
  await audit({
    workspaceId: session.user.workspaceId,
    userId: session.user.id,
    actorName: session.user.name ?? "User",
    action: parsed.data.publish ? "Published" : "Updated",
    resource: "Event page",
    details: event.name,
  });
  return NextResponse.json({
    id: updated.id,
    pageSchema: updated.pageDraft,
    pagePublished: updated.pagePublished,
    modules: updated.modules,
  });
}
