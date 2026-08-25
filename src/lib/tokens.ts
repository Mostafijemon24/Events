import { createHash, randomBytes } from "crypto";

export function newQrToken() {
  return randomBytes(24).toString("hex");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function newRegCode(n: number) {
  return `REG-${String(48000 + n).padStart(5, "0")}`;
}

export function newAptCode() {
  return `APT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
}
