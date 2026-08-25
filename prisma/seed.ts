import { config as loadEnv } from "dotenv";
import { PrismaClient, RoleKey, EventStatus, EventCategory, PaymentStatus, RegistrationStatus, AttendanceStatus, ConsentStatus, ContactSegmentLabel } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { INDUSTRY_DEFAULTS } from "../src/lib/industry-defaults";
import { dbFieldToCanvas, toPublishedSchema } from "../src/lib/forms/codec";
import { DEFAULT_FORM_STEPS } from "../src/lib/forms/catalog";

loadEnv();

const prisma = new PrismaClient();
const AV = ["#5b57d6", "#1a9d54", "#2f6fed", "#c67c05", "#a24bc4", "#d4693d", "#0e9aa7"];
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const token = () => randomBytes(24).toString("hex");
const init = (n: string) => n.split(" ").map((w) => w[0]).slice(0, 2).join("");

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_PRODUCTION_SEED !== "true") {
    throw new Error("Refusing to seed production. Set ALLOW_PRODUCTION_SEED=true only for a disposable environment.");
  }

  try {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE
    "Appointment","IndustryPage","EmailMessage","AutomationRun","AutomationStep","Automation",
    "Campaign","EmailTemplate","FormSubmission","FormField","Form","CheckIn","Registration",
    "OrderItem","Payment","Order","TicketType","EventFaq","AgendaItem","Speaker","Sponsor","EventTask",
    "SegmentMember","ContactTag","Tag","Segment","ContactMessage","Contact","Notification","AuditLog",
    "Invoice","Integration","NotificationPref","SecuritySetting","PaymentMethodSetting",
    "Membership","Role","Account","Session","User","Workspace","Organization","VerificationToken"
    RESTART IDENTITY CASCADE`);
  } catch {
    console.warn("Truncate skipped — database may be empty.");
  }

  const org = await prisma.organization.create({
    data: { name: "Nexus Events", slug: "nexus" },
  });
  const ws = await prisma.workspace.create({
    data: {
      organizationId: org.id,
      name: "Nexus Events",
      slug: "nexus-events",
      initials: "NX",
      tagline: "Enterprise workspace",
      timezone: "America/Los_Angeles",
      currency: "USD",
      billingAddress: "548 Market St, San Francisco, CA 94104",
      fromName: "Nexus Events",
      fromEmail: "events@nexus.com",
      replyTo: "support@nexus.com",
      stripeAccountId: "acct_1NXus",
      plan: "Enterprise",
    },
  });

  const roles = await Promise.all(
    (
      [
        ["OWNER", "Owner", "Full workspace control", "#5b57d6", true, true, true, true, true],
        ["EVENT_MANAGER", "Event Manager", "Runs events end-to-end", "#1a9d54", true, true, true, false, true],
        ["MARKETING", "Marketing", "Campaigns & audience", "#a24bc4", true, true, false, false, true],
        ["CHECKIN_STAFF", "Check-in Staff", "On-site attendance only", "#c67c05", true, false, false, false, false],
        ["VIEWER", "Viewer", "Read-only dashboards", "#8a909c", true, false, false, false, false],
      ] as const
    ).map(([key, name, description, color, canView, canCreate, canEdit, canDelete, canExport]) =>
      prisma.role.create({
        data: { workspaceId: ws.id, key: key as RoleKey, name, description, color, canView, canCreate, canEdit, canDelete, canExport },
      }),
    ),
  );
  const roleBy = Object.fromEntries(roles.map((r) => [r.key, r]));

  const passwordHash = await bcrypt.hash("nexus-demo", 10);
  const team = [
    ["Amara Reeve", "amara@nexus.com", "AR", "EVENT_MANAGER"],
    ["Jordan Hale", "jordan@nexus.com", "JH", "OWNER"],
    ["Marcus Chen", "marcus@nexus.com", "MC", "EVENT_MANAGER"],
    ["Sara Vogel", "sara@nexus.com", "SV", "MARKETING"],
    ["Dev Patel", "dev@nexus.com", "DP", "EVENT_MANAGER"],
    ["Riley Ford", "riley@nexus.com", "RF", "CHECKIN_STAFF"],
    ["Ava Kim", "ava@nexus.com", "AK", "VIEWER"],
  ] as const;

  const users = [];
  for (const [name, email, initials, key] of team) {
    const u = await prisma.user.create({
      data: { name, email, passwordHash, initials, lastActiveAt: new Date() },
    });
    await prisma.membership.create({
      data: { workspaceId: ws.id, userId: u.id, roleId: roleBy[key]!.id, status: "ACTIVE" },
    });
    users.push(u);
  }
  const amara = users[0]!;

  const eventsDef = [
    {
      name: "Tech Summit 2026",
      slug: "tech-summit-2026",
      city: "San Francisco",
      venueName: "Moscone West",
      venueAddress: "800 Howard St, San Francisco, CA 94103",
      startsAt: new Date("2026-09-14T16:00:00Z"),
      endsAt: new Date("2026-09-15T01:00:00Z"),
      status: "REGISTRATION_OPEN" as EventStatus,
      category: "CONFERENCE" as EventCategory,
      capacity: 6000,
      accent: "#5b57d6",
      banner: "linear-gradient(135deg,#6e6af0,#4b47c4)",
      tagline: "Two days of product, engineering and AI — live in San Francisco.",
      description:
        "Tech Summit 2026 brings together 6,000 builders, operators and investors for two days of keynotes, hands-on labs and hallway conversations.\n\nThis year the program focuses on applied AI, platform engineering and the next decade of developer tools.",
    },
    {
      name: "Growth Marketing World",
      slug: "growth-marketing-world",
      city: "New York",
      venueName: "Javits Center",
      venueAddress: "429 11th Ave, New York, NY 10001",
      startsAt: new Date("2026-09-22T13:00:00Z"),
      endsAt: new Date("2026-09-23T22:00:00Z"),
      status: "REGISTRATION_OPEN" as EventStatus,
      category: "CONFERENCE" as EventCategory,
      capacity: 3000,
      accent: "#1a9d54",
      banner: "linear-gradient(135deg,#37c579,#128a48)",
      tagline: "Acquisition, retention and creative that actually converts.",
      description: "A working conference for growth teams — not a vendor zoo.",
    },
    {
      name: "DevOps Days Berlin",
      slug: "devops-days-berlin",
      city: "Berlin",
      venueName: "STATION Berlin",
      venueAddress: "Luckenwalder Str. 4-6, 10963 Berlin",
      startsAt: new Date("2026-10-03T07:00:00Z"),
      endsAt: new Date("2026-10-03T16:00:00Z"),
      status: "STARTS_SOON" as EventStatus,
      category: "WORKSHOP" as EventCategory,
      capacity: 1200,
      accent: "#c67c05",
      banner: "linear-gradient(135deg,#e69a2e,#b5730a)",
      tagline: "Platform, reliability and culture — one day in Berlin.",
      description: "Community-run DevOps Days with talks, ignites and open spaces.",
    },
    {
      name: "FinTech Leaders Forum",
      slug: "fintech-leaders-forum",
      city: "Singapore",
      venueName: "Marina Bay Sands",
      venueAddress: "10 Bayfront Ave, Singapore 018956",
      startsAt: new Date("2026-10-18T01:00:00Z"),
      endsAt: new Date("2026-10-18T10:00:00Z"),
      status: "PUBLISHED" as EventStatus,
      category: "SUMMIT" as EventCategory,
      capacity: 2000,
      accent: "#2f6fed",
      banner: "linear-gradient(135deg,#4d86f5,#1f5ad4)",
      tagline: "Payments, risk and the next rails.",
      description: "Closed-door forum for fintech operators and regulators.",
    },
    {
      name: "Product Craft Meetup",
      slug: "product-craft-meetup",
      city: "Austin",
      venueName: "Capital Factory",
      venueAddress: "701 Brazos St, Austin, TX 78701",
      startsAt: new Date("2026-08-08T23:00:00Z"),
      endsAt: new Date("2026-08-09T02:00:00Z"),
      status: "ENDED" as EventStatus,
      category: "MEETUP" as EventCategory,
      capacity: 450,
      accent: "#8a909c",
      banner: "linear-gradient(135deg,#9aa1ad,#6c7280)",
      tagline: "A night of product stories.",
      description: "Monthly product craft meetup.",
    },
    {
      name: "AI Practitioners Retreat",
      slug: "ai-practitioners-retreat",
      city: "Aspen",
      venueName: "Aspen Meadows",
      venueAddress: "845 Meadows Rd, Aspen, CO 81611",
      startsAt: new Date("2026-11-02T15:00:00Z"),
      endsAt: new Date("2026-11-04T22:00:00Z"),
      status: "DRAFT" as EventStatus,
      category: "RETREAT" as EventCategory,
      capacity: 400,
      accent: "#a24bc4",
      banner: "linear-gradient(135deg,#b168d6,#8a3fb8)",
      tagline: "A small, intense retreat for applied AI teams.",
      description: "Draft program — not yet public.",
    },
  ];

  const events = [];
  for (const e of eventsDef) {
    const ev = await prisma.event.create({
      data: {
        workspaceId: ws.id,
        organizer: "Nexus Events",
        checkInOpensAt: e.status === "DRAFT" ? new Date(e.startsAt.getTime() - 60 * 60 * 1000) : new Date(Date.now() - 60 * 60 * 1000),
        checkInClosesAt: e.status === "ENDED" ? new Date(e.endsAt) : new Date(Date.now() + 60 * 24 * 3600_000),
        ...e,
      },
    });
    events.push(ev);
  }
  const summit = events[0]!;
  await prisma.event.update({
    where: { id: summit.id },
    data: {
      modules: {
        seating: { rows: 6, seatsPerRow: 10, taken: [] },
        tables: { count: 8, seatsPerTable: 8, taken: [] },
        poll: {
          question: "Which track are you most excited for?",
          options: [
            { id: "opt-eng", label: "Engineering", votes: 0 },
            { id: "opt-design", label: "Design", votes: 0 },
            { id: "opt-growth", label: "Growth", votes: 0 },
          ],
        },
        rooms: [
          { id: "rm1", name: "City King", details: "Moscone block · 1 king", priceLabel: "$289 / night", remain: 14 },
          { id: "rm2", name: "Double Queen", details: "Moscone block · 2 queens", priceLabel: "$319 / night", remain: 8 },
        ],
      },
    },
  });

  const ticketSpecs = [
    { name: "General Admission", priceCents: 14900, capacity: 3000, groupName: "Standard", color: "var(--primary)" },
    { name: "Pro Pass", priceCents: 34900, capacity: 1200, groupName: "Standard", color: "#6f6be0", badge: "Popular" },
    { name: "VIP", priceCents: 89900, capacity: 800, groupName: "Premium", color: "#8a4bc9" },
    { name: "Group", priceCents: 24900, capacity: 1000, groupName: "Teams", color: "var(--info)" },
  ];
  const ticketsByEvent: Record<string, { id: string; name: string; priceCents: number }[]> = {};
  for (const ev of events) {
    const created = [];
    for (const [i, t] of ticketSpecs.entries()) {
      const cap = ev.slug === "product-craft-meetup" ? Math.round(t.capacity / 10) : ev.status === "DRAFT" ? t.capacity : t.capacity;
      const row = await prisma.ticketType.create({
        data: { eventId: ev.id, ...t, capacity: cap, sortOrder: i, onSale: ev.status !== "DRAFT" && ev.status !== "ENDED" },
      });
      created.push(row);
    }
    ticketsByEvent[ev.id] = created;
  }

  await prisma.speaker.createMany({
    data: [
      ["Priya Nair", "Head of Growth, Northwind", "PN", "#5b57d6"],
      ["Marcus Lee", "Engineering Lead, Fluxlabs", "ML", "#1a9d54"],
      ["Sofia Alvarez", "Design Director, Brightpath", "SA", "#2f6fed"],
      ["Dan Whitmore", "VP Sales, Apex Group", "DW", "#c67c05"],
      ["Yuki Tanaka", "Founder, Mono", "YT", "#a24bc4"],
      ["Amara Reeve", "Event Manager, Nexus", "AR", "#d4693d"],
    ].map(([name, role, initials, color], i) => ({ eventId: summit.id, name, role, initials, color, sortOrder: i })),
  });
  await prisma.agendaItem.createMany({
    data: [
      { dayIndex: 0, startsAt: "09:00", duration: "30m", title: "Doors & breakfast", who: "Nexus team", type: "Break", typeColor: "#8a909c" },
      { dayIndex: 0, startsAt: "09:30", duration: "40m", title: "Opening keynote", who: "Priya Nair", type: "Keynote", typeColor: "#5b57d6" },
      { dayIndex: 0, startsAt: "10:20", duration: "45m", title: "Platform engineering in 2026", who: "Marcus Lee", type: "Talk", typeColor: "var(--primary)" },
      { dayIndex: 0, startsAt: "11:15", duration: "45m", title: "Designing AI-native products", who: "Sofia Alvarez", type: "Talk", typeColor: "var(--primary)" },
      { dayIndex: 0, startsAt: "12:00", duration: "60m", title: "Lunch", who: "Sponsors hall", type: "Break", typeColor: "#8a909c" },
      { dayIndex: 0, startsAt: "13:15", duration: "90m", title: "Hands-on lab: event intelligence", who: "Nexus Events", type: "Lab", typeColor: "#1a9d54" },
    ].map((a, i) => ({ eventId: summit.id, ...a, sortOrder: i })),
  });
  await prisma.sponsor.createMany({
    data: ["Northwind", "Fluxlabs", "Apex Group", "Meridian", "Driftly", "Lumen"].map((name, i) => ({
      eventId: summit.id,
      tier: i < 2 ? "Presenting" : i < 4 ? "Gold" : "Silver",
      name,
      sortOrder: i,
    })),
  });
  await prisma.eventFaq.createMany({
    data: [
      { question: "Is there a virtual option?", answer: "Yes — Pro and VIP tickets include a live stream and recordings." },
      { question: "What’s the refund policy?", answer: "Full refunds until 14 days before the event; 50% after that." },
      { question: "Are meals included?", answer: "Breakfast and lunch are included for all ticket types." },
      { question: "When does check-in open?", answer: "Self check-in opens 60 minutes before doors. QR is not automatic attendance." },
    ].map((f, i) => ({ eventId: summit.id, ...f, sortOrder: i })),
  });
  await prisma.eventTask.createMany({
    data: [
      { title: "Finalize keynote AV run-of-show", dueLabel: "Due today", done: false },
      { title: "Approve VIP dinner guest list", dueLabel: "Due Sep 10", done: false },
      { title: "Publish session catalog", dueLabel: "Completed", done: true },
      { title: "Confirm badge printing vendor", dueLabel: "Completed", done: true },
    ].map((t, i) => ({ eventId: summit.id, ...t, sortOrder: i })),
  });

  const people: {
    name: string;
    email: string;
    company: string;
    title: string;
    ticket: string;
    pay: PaymentStatus;
    att: AttendanceStatus;
    status: RegistrationStatus;
    consent: ConsentStatus;
    segment: ContactSegmentLabel;
    score: number;
  }[] = [
    { name: "Priya Nair", email: "priya@northwind.io", company: "Northwind", title: "Head of Growth", ticket: "VIP", pay: "PAID", att: "CHECKED_IN", status: "CONFIRMED", consent: "SUBSCRIBED", segment: "VIP", score: 92 },
    { name: "Marcus Lee", email: "marcus@fluxlabs.co", company: "Fluxlabs", title: "Engineering Lead", ticket: "Pro Pass", pay: "PAID", att: "NOT_YET", status: "CONFIRMED", consent: "SUBSCRIBED", segment: "CUSTOMER", score: 74 },
    { name: "Sofia Alvarez", email: "sofia@brightpath.org", company: "Brightpath", title: "Designer", ticket: "General Admission", pay: "PENDING", att: "NOT_YET", status: "PENDING", consent: "UNKNOWN", segment: "PROSPECT", score: 41 },
    { name: "Dan Whitmore", email: "dan@apexgroup.com", company: "Apex Group", title: "VP Sales", ticket: "VIP", pay: "PAID", att: "CHECKED_IN", status: "CONFIRMED", consent: "SUBSCRIBED", segment: "VIP", score: 88 },
    { name: "Yuki Tanaka", email: "yuki@mono.jp", company: "Mono", title: "Founder", ticket: "Group", pay: "PAID", att: "NOT_YET", status: "CONFIRMED", consent: "SUBSCRIBED", segment: "CUSTOMER", score: 66 },
    { name: "Ava Bennett", email: "ava@lumen.design", company: "Lumen", title: "Design Lead", ticket: "Pro Pass", pay: "FAILED", att: "NO_SHOW", status: "CANCELLED", consent: "UNSUBSCRIBED", segment: "PROSPECT", score: 22 },
    { name: "Omar Haddad", email: "omar@vectorlabs.io", company: "Vector", title: "SRE", ticket: "General Admission", pay: "PAID", att: "CHECKED_IN", status: "CONFIRMED", consent: "SUBSCRIBED", segment: "CUSTOMER", score: 58 },
    { name: "Lena Kowalski", email: "lena@northstar.eu", company: "Northstar", title: "PM", ticket: "VIP", pay: "REFUNDED", att: "NO_SHOW", status: "CANCELLED", consent: "UNKNOWN", segment: "PROSPECT", score: 19 },
    { name: "Noah Kim", email: "noah@driftly.app", company: "Driftly", title: "Developer", ticket: "General Admission", pay: "PAID", att: "CHECKED_IN", status: "CONFIRMED", consent: "SUBSCRIBED", segment: "CUSTOMER", score: 61 },
    { name: "Grace Okafor", email: "grace@meridian.co", company: "Meridian", title: "Director", ticket: "Pro Pass", pay: "PENDING", att: "NOT_YET", status: "WAITLIST", consent: "SUBSCRIBED", segment: "PROSPECT", score: 47 },
    { name: "Rahim Ahmed", email: "rahim@nexus.com", company: "Nexus", title: "Partner", ticket: "VIP", pay: "PAID", att: "CHECKED_IN", status: "CONFIRMED", consent: "SUBSCRIBED", segment: "VIP", score: 81 },
    { name: "Karim Hasan", email: "karim@fluxlabs.co", company: "Fluxlabs", title: "PM", ticket: "Pro Pass", pay: "PAID", att: "CHECKED_IN", status: "CONFIRMED", consent: "SUBSCRIBED", segment: "CUSTOMER", score: 70 },
    { name: "Nadia Akter", email: "nadia@brightpath.org", company: "Brightpath", title: "Marketer", ticket: "General Admission", pay: "PAID", att: "CHECKED_IN", status: "CONFIRMED", consent: "SUBSCRIBED", segment: "CUSTOMER", score: 55 },
  ];

  const extras = [
    "Jordan Reyes", "Hana Park", "Theo Brandt", "Maya Santos", "Elena Cruz", "Wei Lin", "Kenji Mori",
    "Lena Byrne", "Nadia Islam", "Riley Foster", "Daniel Okafor", "Hana Kim", "Amara Boyd",
  ];
  extras.forEach((name, i) => {
    const email = `${name.toLowerCase().replace(/ /g, ".")}@guest.dev`;
    people.push({
      name,
      email,
      company: "Guest Co",
      title: "Attendee",
      ticket: ticketSpecs[i % 4]!.name,
      pay: "PAID",
      att: i % 3 === 0 ? "CHECKED_IN" : "NOT_YET",
      status: "CONFIRMED",
      consent: "SUBSCRIBED",
      segment: i % 5 === 0 ? "VIP" : "CUSTOMER",
      score: 30 + i * 3,
    });
  });

  const tags = await Promise.all(
    ["VIP", "Speaker", "Press", "Sponsor", "First-time"].map((name, i) =>
      prisma.tag.create({ data: { workspaceId: ws.id, name, color: AV[i]! } }),
    ),
  );

  const contacts = [];
  for (const [i, p] of people.entries()) {
    const c = await prisma.contact.create({
      data: {
        workspaceId: ws.id,
        name: p.name,
        email: p.email,
        phone: `+1 (415) 555-0${String(100 + i).slice(-3)}`,
        company: p.company,
        title: p.title,
        initials: init(p.name),
        avatarColor: AV[i % AV.length]!,
        segmentLabel: p.segment,
        consent: p.consent,
        leadScore: p.score,
      },
    });
    contacts.push({ ...c, spec: p });
    if (i < 5) {
      await prisma.contactTag.create({ data: { contactId: c.id, tagId: tags[i % tags.length]!.id } });
    }
  }

  let regN = 0;
  for (const [i, c] of contacts.entries()) {
    const ev = events[i % 3]!;
    const tix = ticketsByEvent[ev.id]!;
    const spec = c.spec;
    const ticket = tix.find((t) => t.name === spec.ticket) ?? tix[0]!;
    const qr = token();
    const fee = Math.round(ticket.priceCents * 0.04);
    const order =
      spec.pay === "PENDING" && ticket.priceCents === 0
        ? null
        : await prisma.order.create({
            data: {
              eventId: ev.id,
              contactId: c.id,
              email: c.email,
              name: c.name,
              status: spec.pay,
              subtotalCents: ticket.priceCents,
              feeCents: fee,
              totalCents: ticket.priceCents + fee,
              items: { create: { ticketTypeId: ticket.id, quantity: 1, unitCents: ticket.priceCents } },
              payments: spec.pay === "PENDING" ? undefined : {
                create: {
                  amountCents: ticket.priceCents + fee,
                  status: spec.pay,
                  method: "card",
                  last4: "4821",
                  processorRef: `TXN-${90400 + i}`,
                },
              },
            },
          });
    const reg = await prisma.registration.create({
      data: {
        code: `REG-${48210 - regN}`,
        eventId: ev.id,
        contactId: c.id,
        ticketTypeId: ticket.id,
        orderId: order?.id,
        status: spec.status,
        paymentStatus: spec.pay,
        attendance: spec.att,
        qrTokenHash: hash(qr),
        dietary: i % 3 === 0 ? "Vegetarian" : "None",
        createdAt: new Date(Date.now() - (i + 1) * 3600_000 * 6),
      },
    });
    if (spec.pay === "PAID") {
      await prisma.ticketType.update({ where: { id: ticket.id }, data: { soldCount: { increment: 1 } } });
    }
    if (spec.att === "CHECKED_IN") {
      await prisma.checkIn.create({
        data: {
          registrationId: reg.id,
          method: i % 3 === 0 ? "SELF" : i % 3 === 1 ? "STAFF" : "KIOSK",
          result: "success",
          createdAt: new Date(Date.now() - i * 60_000),
        },
      });
    }
    regN += 1;
    if (i === 0) {
      // store demo QR in audit for Rahim-like first VIP
      await prisma.auditLog.create({
        data: {
          workspaceId: ws.id,
          userId: amara.id,
          actorName: "System",
          action: "Created",
          resource: "Registration",
          details: `${reg.code} · ${c.name} · demo QR token stored locally`,
          ip: "api · webhook",
          device: "webhook",
        },
      });
    }
  }

  const form = await prisma.form.create({
    data: {
      workspaceId: ws.id,
      eventId: summit.id,
      name: "Tech Summit registration",
      slug: "tech-summit-registration",
      description: "6 fields · 2 required",
      status: "ACTIVE",
      publishedVersion: 1,
      publishedAt: new Date(),
      steps: DEFAULT_FORM_STEPS,
      fields: {
        create: [
          { type: "text", label: "Full name", required: true, sortOrder: 0 },
          { type: "email", label: "Email", required: true, sortOrder: 1 },
          { type: "text", label: "Company", required: false, sortOrder: 2 },
          { type: "select", label: "Job title", required: false, sortOrder: 3, options: ["Engineer", "Designer", "Founder"] },
          { type: "select", label: "Dietary", required: false, sortOrder: 4, options: ["None", "Vegetarian", "Vegan"] },
          { type: "checkbox", label: "Marketing opt-in", required: false, sortOrder: 5 },
        ],
      },
    },
  });
  const seededFields = await prisma.formField.findMany({ where: { formId: form.id }, orderBy: { sortOrder: "asc" } });
  await prisma.form.update({
    where: { id: form.id },
    data: { publishedSchema: toPublishedSchema(1, DEFAULT_FORM_STEPS, seededFields.map(dbFieldToCanvas)) },
  });
  await prisma.formSubmission.createMany({
    data: contacts.slice(0, 8).map((c) => ({
      formId: form.id,
      payload: { name: c.name, email: c.email },
    })),
  });

  const vipSeg = await prisma.segment.create({
    data: {
      workspaceId: ws.id,
      name: "VIP Attendees",
      criteria: "Ticket is VIP AND consent is Subscribed",
      rules: [
        { field: "ticket", op: "is", value: "VIP" },
        { field: "consent", op: "is", value: "subscribed" },
      ],
    },
  });
  await prisma.segment.createMany({
    data: [
      { workspaceId: ws.id, name: "High intent", criteria: "Lead score ≥ 70", rules: [{ field: "score", op: "gte", value: "70" }] },
      { workspaceId: ws.id, name: "Unpaid pending", criteria: "Payment is Pending", rules: [{ field: "status", op: "is", value: "pending" }] },
      { workspaceId: ws.id, name: "Checked-in VIPs", criteria: "VIP and checked in", rules: [{ field: "ticket", op: "is", value: "VIP" }] },
    ],
  });

  const tpl = await prisma.emailTemplate.create({
    data: { workspaceId: ws.id, name: "Registration confirmation", category: "Transactional", subject: "You're in — {{event}}" },
  });
  await prisma.emailTemplate.createMany({
    data: [
      { workspaceId: ws.id, name: "Early bird ends Friday", category: "Campaign" },
      { workspaceId: ws.id, name: "Speaker lineup reveal", category: "Campaign" },
      { workspaceId: ws.id, name: "Payment reminder", category: "Automation" },
      { workspaceId: ws.id, name: "No-show follow-up", category: "Automation" },
      { workspaceId: ws.id, name: "Post-event thank you", category: "Transactional" },
      { workspaceId: ws.id, name: "Waitlist open", category: "Campaign" },
      { workspaceId: ws.id, name: "VIP dinner invite", category: "Campaign" },
    ],
  });

  await prisma.campaign.createMany({
    data: [
      { workspaceId: ws.id, eventId: summit.id, segmentId: vipSeg.id, templateId: tpl.id, name: "Early bird ends Friday", subject: "Early bird ends Friday", status: "SENT", sentCount: 8204, openCount: 3364, clickCount: 984, sentAt: new Date() },
      { workspaceId: ws.id, eventId: summit.id, name: "Speaker lineup reveal", subject: "Meet the speakers", status: "SENT", sentCount: 6180, openCount: 2348, clickCount: 556, sentAt: new Date() },
      { workspaceId: ws.id, eventId: summit.id, name: "Final call — 2 weeks", subject: "Two weeks to go", status: "SCHEDULED", scheduledAt: new Date("2026-08-31") },
      { workspaceId: ws.id, name: "Nurture — high intent", subject: "Still thinking it over?", status: "DRAFT" },
      { workspaceId: ws.id, name: "No-show winback", subject: "We missed you", status: "PAUSED" },
    ],
  });

  const auto = await prisma.automation.create({
    data: {
      workspaceId: ws.id,
      eventId: summit.id,
      name: "Post-registration",
      trigger: "REGISTRATION",
      status: "ACTIVE",
      enrolled: 1284,
      steps: {
        create: [
          { kind: "trigger", title: "New registration", config: {}, sortOrder: 0 },
          { kind: "email", title: "Send confirmation", config: { subject: "You're registered" }, sortOrder: 1 },
          { kind: "wait", title: "Wait 1 day", config: { hours: 24 }, sortOrder: 2 },
          { kind: "condition", title: "Payment received?", config: { field: "payment" }, sortOrder: 3 },
          { kind: "email", title: "Receipt + ticket", config: { subject: "Your receipt" }, sortOrder: 4, branch: "yes" },
          { kind: "email", title: "Payment reminder", config: { subject: "Complete your payment" }, sortOrder: 5, branch: "no" },
        ],
      },
    },
  });
  await prisma.automation.createMany({
    data: [
      { workspaceId: ws.id, eventId: summit.id, name: "Check-in thank you", trigger: "CHECKED_IN", status: "ACTIVE", enrolled: 986 },
      { workspaceId: ws.id, eventId: summit.id, name: "No-show follow-up", trigger: "NO_SHOW", status: "ACTIVE", enrolled: 42 },
      { workspaceId: ws.id, eventId: summit.id, name: "Event-end survey", trigger: "EVENT_ENDS", status: "DRAFT", enrolled: 0 },
      { workspaceId: ws.id, name: "Payment reminder", trigger: "PAYMENT_FAILED", status: "PAUSED", enrolled: 18 },
    ],
  });
  void auto;

  await prisma.notification.createMany({
    data: [
      { workspaceId: ws.id, userId: amara.id, title: "New registration", text: "— Priya Nair · Tech Summit 2026", kind: "registration", href: "/registrations", read: false },
      { workspaceId: ws.id, userId: amara.id, title: "Payment received", text: "$1,200 · VIP · card ending 4821", kind: "payment", href: "/payments", read: false },
      { workspaceId: ws.id, title: "Event approaching", text: "DevOps Days Berlin starts in 6 days", kind: "event", href: "/events", read: true },
      { workspaceId: ws.id, title: "Campaign completed", text: "“Early bird ends Friday” · 41% open rate", kind: "campaign", href: "/marketing", read: true },
      { workspaceId: ws.id, title: "Automation error", text: "“Payment reminder” hit a send limit", kind: "automation", href: "/marketing", read: true },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      { workspaceId: ws.id, userId: amara.id, actorName: "Amara Reeve", action: "Published", resource: "Event", details: "Tech Summit 2026", ip: "198.51.100.24 · macOS" },
      { workspaceId: ws.id, actorName: "System", action: "Created", resource: "Registration", details: "REG-48210 · Priya Nair", ip: "api · webhook" },
      { workspaceId: ws.id, actorName: "Marcus Chen", action: "Exported", resource: "Registrations", details: "CSV export", ip: "203.0.113.9 · Windows" },
      { workspaceId: ws.id, userId: amara.id, actorName: "Amara Reeve", action: "Updated", resource: "Ticket", details: "VIP price $799 → $899", ip: "198.51.100.24 · macOS" },
      { workspaceId: ws.id, actorName: "Sara Vogel", action: "Created", resource: "Campaign", details: "“Final call — 2 weeks”", ip: "198.51.100.77 · iOS" },
      { workspaceId: ws.id, actorName: "System", action: "Updated", resource: "Segment", details: "VIP Attendees recomputed", ip: "api · scheduler" },
      { workspaceId: ws.id, actorName: "Marcus Chen", action: "Deleted", resource: "Form field", details: "Removed “Fax number”", ip: "203.0.113.9 · Windows" },
      { workspaceId: ws.id, actorName: "Dev Patel", action: "Logged in", resource: "Session", details: "SSO via Okta", ip: "198.51.100.5 · Linux" },
      { workspaceId: ws.id, userId: amara.id, actorName: "Amara Reeve", action: "Updated", resource: "Role", details: "Marketing +Export permission", ip: "198.51.100.24 · macOS" },
      { workspaceId: ws.id, actorName: "System", action: "Created", resource: "Payment", details: "TXN-90412 · $899", ip: "api · Stripe" },
    ],
  });

  await prisma.integration.createMany({
    data: [
      { workspaceId: ws.id, key: "stripe", name: "Stripe", description: "Payments & payouts", mark: "S", bg: "#635bff", fg: "#fff", connected: true },
      { workspaceId: ws.id, key: "resend", name: "Resend", description: "Transactional email", mark: "R", bg: "#000", fg: "#fff", connected: true },
      { workspaceId: ws.id, key: "okta", name: "Okta", description: "SSO / SAML", mark: "O", bg: "#007dc1", fg: "#fff", connected: true },
      { workspaceId: ws.id, key: "slack", name: "Slack", description: "Team alerts", mark: "Sl", bg: "#4a154b", fg: "#fff", connected: false },
      { workspaceId: ws.id, key: "hubspot", name: "HubSpot", description: "CRM sync", mark: "H", bg: "#ff7a59", fg: "#fff", connected: false },
      { workspaceId: ws.id, key: "zapier", name: "Zapier", description: "Workflows", mark: "Z", bg: "#ff4a00", fg: "#fff", connected: true },
      { workspaceId: ws.id, key: "ga", name: "Google Analytics", description: "Public page analytics", mark: "G", bg: "#f9ab00", fg: "#fff", connected: false },
      { workspaceId: ws.id, key: "twilio", name: "Twilio", description: "SMS reminders", mark: "T", bg: "#f22f46", fg: "#fff", connected: false },
    ],
  });
  await prisma.invoice.createMany({
    data: [
      { workspaceId: ws.id, number: "INV-2026-08", amountCents: 240000, date: new Date("2026-08-01") },
      { workspaceId: ws.id, number: "INV-2026-07", amountCents: 240000, date: new Date("2026-07-01") },
      { workspaceId: ws.id, number: "INV-2026-06", amountCents: 240000, date: new Date("2026-06-01") },
      { workspaceId: ws.id, number: "INV-2026-05", amountCents: 240000, date: new Date("2026-05-01") },
    ],
  });
  await prisma.notificationPref.createMany({
    data: [
      { workspaceId: ws.id, key: "reg", label: "New registration", description: "When someone registers", email: true, push: true, inApp: true },
      { workspaceId: ws.id, key: "pay", label: "Payment received", description: "Successful transactions", email: true, push: false, inApp: true },
      { workspaceId: ws.id, key: "payfail", label: "Payment failed", description: "Declined or errored charges", email: true, push: true, inApp: true },
      { workspaceId: ws.id, key: "ci", label: "Check-in activity", description: "On-site attendance events", email: false, push: true, inApp: true },
      { workspaceId: ws.id, key: "camp", label: "Campaign completed", description: "When a send finishes", email: true, push: false, inApp: true },
      { workspaceId: ws.id, key: "auto", label: "Automation error", description: "When a workflow fails", email: true, push: true, inApp: true },
    ],
  });
  await prisma.securitySetting.createMany({
    data: [
      { workspaceId: ws.id, key: "sso", label: "Single Sign-On (SSO)", description: "SAML 2.0 via Okta · enforced for all members", enabled: true },
      { workspaceId: ws.id, key: "2fa", label: "Two-factor authentication", description: "Require 2FA for every login", enabled: true },
      { workspaceId: ws.id, key: "ip", label: "IP allowlist", description: "Restrict access to approved networks", enabled: false },
      { workspaceId: ws.id, key: "timeout", label: "Session timeout", description: "Auto sign-out after inactivity", value: "30 minutes" },
      { workspaceId: ws.id, key: "password", label: "Password policy", description: "Minimum complexity requirements", value: "Strong · 12+ chars" },
    ],
  });
  await prisma.paymentMethodSetting.createMany({
    data: [
      { workspaceId: ws.id, label: "Credit & debit cards", enabled: true },
      { workspaceId: ws.id, label: "Apple Pay & Google Pay", enabled: true },
      { workspaceId: ws.id, label: "ACH / bank transfer", enabled: true },
      { workspaceId: ws.id, label: "Buy now, pay later (Klarna)", enabled: false },
    ],
  });

  for (const [slug, def] of Object.entries(INDUSTRY_DEFAULTS)) {
    await prisma.industryPage.create({
      data: {
        workspaceId: ws.id,
        slug,
        label: def.label,
        layout: def.layout,
        accent: def.accent,
        soft: def.soft,
        content: def,
      },
    });
  }

  const { recomputeSegments } = await import("../src/lib/segments");
  await recomputeSegments(ws.id);

  console.log("Seeded Nexus Events workspace.");
  console.log("Login: amara@nexus.com / nexus-demo");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
