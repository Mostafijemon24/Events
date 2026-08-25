import { test } from "node:test";
import assert from "node:assert/strict";
import { hashToken, newAptCode, newRegCode } from "./tokens";
import { parseCategory, parseVisibility } from "./categories";

test("hashes QR tokens stably", () => {
  assert.equal(hashToken("abc"), hashToken("abc"));
  assert.notEqual(hashToken("abc"), hashToken("abd"));
  assert.equal(hashToken("abc").length, 64);
});

test("registration codes pad to five digits", () => {
  assert.equal(newRegCode(10), "REG-48010");
});

test("appointment codes include the year", () => {
  assert.match(newAptCode(), /^APT-\d{4}-\d{4}$/);
});

test("maps wizard categories onto Prisma enums", () => {
  assert.equal(parseCategory("Graduation Ceremony"), "GRADUATION");
  assert.equal(parseCategory("Wedding Program"), "WEDDING");
  assert.equal(parseCategory("Conference"), "CONFERENCE");
  assert.equal(parseCategory("unknown"), "CONFERENCE");
});

test("parses visibility from prototype labels", () => {
  assert.equal(parseVisibility("Public — listed on your event page"), "PUBLIC");
  assert.equal(parseVisibility("Unlisted — link only"), "UNLISTED");
  assert.equal(parseVisibility("Private — invite only"), "PRIVATE");
});
