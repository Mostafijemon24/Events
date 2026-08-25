import { PrismaClient, RoleKey } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const p = new PrismaClient();
const email = (process.env.ADMIN_EMAIL || "admin@avonixai.com").toLowerCase();
const pass = process.env.ADMIN_PASS || randomBytes(12).toString("base64url").slice(0, 16);

async function main() {
  const passwordHash = await bcrypt.hash(pass, 10);

  let org = await p.organization.findUnique({ where: { slug: "avonix" } });
  if (!org) org = await p.organization.create({ data: { name: "Avonix", slug: "avonix" } });

  let ws = await p.workspace.findUnique({ where: { slug: "avonix-events" } });
  if (!ws) {
    ws = await p.workspace.create({
      data: {
        organizationId: org.id,
        name: "Avonix Events",
        slug: "avonix-events",
        initials: "AE",
        fromEmail: email,
        replyTo: email,
      },
    });
  }

  const defs: { key: RoleKey; name: string; description: string; color: string; canView: boolean; canCreate: boolean; canEdit: boolean; canDelete: boolean; canExport: boolean }[] = [
    { key: "OWNER", name: "Owner", description: "Full access", color: "#5b57d6", canView: true, canCreate: true, canEdit: true, canDelete: true, canExport: true },
    { key: "EVENT_MANAGER", name: "Event Manager", description: "Runs events", color: "#1a9d54", canView: true, canCreate: true, canEdit: true, canDelete: false, canExport: true },
    { key: "MARKETING", name: "Marketing", description: "Campaigns", color: "#a24bc4", canView: true, canCreate: true, canEdit: false, canDelete: false, canExport: true },
    { key: "CHECKIN_STAFF", name: "Check-in Staff", description: "Check-in only", color: "#c67c05", canView: true, canCreate: false, canEdit: false, canDelete: false, canExport: false },
    { key: "VIEWER", name: "Viewer", description: "Read only", color: "#8a909c", canView: true, canCreate: false, canEdit: false, canDelete: false, canExport: false },
  ];

  for (const d of defs) {
    await p.role.upsert({
      where: { workspaceId_key: { workspaceId: ws.id, key: d.key } },
      update: {},
      create: { workspaceId: ws.id, ...d },
    });
  }

  const owner = await p.role.findUnique({ where: { workspaceId_key: { workspaceId: ws.id, key: "OWNER" } } });
  if (!owner) throw new Error("owner-role-missing");

  const existing = await p.user.findUnique({ where: { email } });
  const user = existing
    ? await p.user.update({ where: { email }, data: { passwordHash } })
    : await p.user.create({ data: { email, name: "Admin", passwordHash, initials: "AD" } });

  await p.membership.upsert({
    where: { workspaceId_userId: { workspaceId: ws.id, userId: user.id } },
    update: { roleId: owner.id, status: "ACTIVE" },
    create: { workspaceId: ws.id, userId: user.id, roleId: owner.id, status: "ACTIVE" },
  });

  const check = await bcrypt.compare(pass, user.passwordHash ?? "");
  if (!check) throw new Error("hash-mismatch");

  console.log("password-reset-ok");
  console.log(`LOGIN_EMAIL=${email}`);
  console.log(`LOGIN_PASS=${pass}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => p.$disconnect());
