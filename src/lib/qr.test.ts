import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeRegistrationQr, parseCheckInInput, verifySignedQr } from "./qr";
import { applyPromo, promoDiscountBps, platformFeeCents } from "./promo";

test("parses signed QR, hex token, and registration codes", () => {
  process.env.AUTH_SECRET = "unit-test-secret-not-for-production";
  const payload = encodeRegistrationQr("reg_abc", "evt_1");
  const parsed = parseCheckInInput(payload);
  assert.equal(parsed.signed?.registrationId, "reg_abc");
  assert.equal(verifySignedQr("reg_abc", "evt_1", parsed.signed!.mac), true);
  assert.equal(verifySignedQr("reg_abc", "evt_other", parsed.signed!.mac), false);
  assert.deepEqual(parseCheckInInput("eai1." + "ab".repeat(24)), { token: "ab".repeat(24) });
  assert.deepEqual(parseCheckInInput("REG-48210"), { code: "REG-48210" });
});

test("promo codes come from PROMO_CODES and reject unknown values", () => {
  process.env.PROMO_CODES = "nexus10:10,staff:25";
  assert.equal(promoDiscountBps("nexus10"), 1000);
  assert.equal(applyPromo(10000, "nexus10"), 1000);
  assert.equal(promoDiscountBps("unknown"), 0);
  assert.equal(applyPromo(10000, "unknown"), 0);
});

test("platform fee uses PLATFORM_FEE_BPS with a 20% cap", () => {
  process.env.PLATFORM_FEE_BPS = "400";
  assert.equal(platformFeeCents(10000), 400);
  process.env.PLATFORM_FEE_BPS = "99999";
  assert.equal(platformFeeCents(10000), 2000);
});
