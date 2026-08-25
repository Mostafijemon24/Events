import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

type Rule = { field: string; op: string; value: string };

export async function recomputeSegments(workspaceId: string) {
  const segments = await prisma.segment.findMany({ where: { workspaceId } });
  const contacts = await prisma.contact.findMany({
    where: { workspaceId },
    include: { registrations: { include: { ticketType: true, event: true } }, tags: { include: { tag: true } } },
  });

  for (const seg of segments) {
    const rules = (seg.rules as Rule[]) ?? [];
    const matched = contacts.filter((c) => rules.every((r) => matchRule(c, r)));
    await prisma.segmentMember.deleteMany({ where: { segmentId: seg.id } });
    if (matched.length) {
      await prisma.segmentMember.createMany({
        data: matched.map((c) => ({ segmentId: seg.id, contactId: c.id })),
        skipDuplicates: true,
      });
    }
    await prisma.segment.update({
      where: { id: seg.id },
      data: { memberCount: matched.length },
    });
  }
}

function matchRule(
  c: Prisma.ContactGetPayload<{
    include: { registrations: { include: { ticketType: true; event: true } }; tags: { include: { tag: true } } };
  }>,
  r: Rule,
) {
  const v = r.value.toLowerCase();
  if (r.field === "ticket") {
    const has = c.registrations.some((reg) => reg.ticketType.name.toLowerCase().includes(v));
    return r.op === "is" ? has : !has;
  }
  if (r.field === "consent") {
    const has = c.consent.toLowerCase() === v;
    return r.op === "is" ? has : !has;
  }
  if (r.field === "score") {
    const n = Number(r.value);
    if (r.op === "gte") return c.leadScore >= n;
    if (r.op === "lte") return c.leadScore <= n;
    return c.leadScore === n;
  }
  if (r.field === "tag") {
    const has = c.tags.some((t) => t.tag.name.toLowerCase() === v);
    return r.op === "is" ? has : !has;
  }
  if (r.field === "status") {
    const has = c.registrations.some((reg) => reg.status.toLowerCase() === v);
    return r.op === "is" ? has : !has;
  }
  return true;
}
