import type { RoleKey } from "@prisma/client";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export const ROLE_MATRIX: Record<
  RoleKey,
  { view: boolean; create: boolean; edit: boolean; del: boolean; exp: boolean }
> = {
  OWNER: { view: true, create: true, edit: true, del: true, exp: true },
  EVENT_MANAGER: { view: true, create: true, edit: true, del: false, exp: true },
  MARKETING: { view: true, create: true, edit: false, del: false, exp: true },
  CHECKIN_STAFF: { view: true, create: false, edit: false, del: false, exp: false },
  VIEWER: { view: true, create: false, edit: false, del: false, exp: false },
};

export async function requireSession() {
  const session = await auth();
  if (!session?.user?.id || !session.user.workspaceId) redirect("/login");
  return session;
}

export function can(role: RoleKey, action: "view" | "create" | "edit" | "del" | "exp") {
  return ROLE_MATRIX[role][action];
}

export function staffOnly(role: RoleKey) {
  return role === "CHECKIN_STAFF";
}
