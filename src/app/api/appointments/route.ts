import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { newAptCode } from "@/lib/tokens";
import { initials, avatarColor } from "@/lib/format";
import { audit, notify } from "@/lib/audit";
import { sendTemplatedEmail } from "@/lib/email";

const schema = z.object({
  pageId: z.string(),
  date: z.string(),
  time: z.string(),
  name: z.string().optional(),
  email: z.string().email().optional(),
  service: z.object({
    name: z.string(),
    price: z.string(),
    dur: z.string(),
  }),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid booking" }, { status: 400 });
  const { pageId, date, time, service, name, email } = parsed.data;
  const page = await prisma.industryPage.findUnique({ where: { id: pageId } });
  if (!page) return NextResponse.json({ error: "Page not found" }, { status: 404 });

  let contactId: string | undefined;
  if (email) {
    const existing = await prisma.contact.findUnique({
      where: { workspaceId_email: { workspaceId: page.workspaceId, email: email.toLowerCase() } },
    });
    const contact =
      existing ??
      (await prisma.contact.create({
        data: {
          workspaceId: page.workspaceId,
          name: name || email.split("@")[0]!,
          email: email.toLowerCase(),
          initials: initials(name || email),
          avatarColor: avatarColor(Date.now()),
          consent: "SUBSCRIBED",
        },
      }));
    contactId = contact.id;
  }

  const apt = await prisma.appointment.create({
    data: {
      workspaceId: page.workspaceId,
      pageId: page.id,
      contactId,
      code: newAptCode(),
      serviceName: service.name,
      servicePrice: service.price,
      serviceDur: service.dur,
      dateLabel: date,
      timeLabel: time,
      status: "requested",
    },
  });

  await notify({
    workspaceId: page.workspaceId,
    title: "Appointment requested",
    text: `— ${service.name} · ${date} ${time}`,
    kind: "event",
    href: "/templates",
  });
  await audit({
    workspaceId: page.workspaceId,
    actorName: name || "Guest",
    action: "Created",
    resource: "Appointment",
    details: `${apt.code} · ${service.name}`,
  });

  if (email) {
    await sendTemplatedEmail({
      workspaceId: page.workspaceId,
      toEmail: email,
      toName: name,
      subject: `Appointment requested — ${service.name}`,
      html: `<p>Your appointment request <strong>${apt.code}</strong> for ${service.name} on ${date} at ${time} has been received.</p>`,
    });
  }

  return NextResponse.json({ code: apt.code, id: apt.id });
}
