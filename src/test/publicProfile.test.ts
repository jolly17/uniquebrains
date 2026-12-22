import { describe, expect, it } from "vitest";
import { hasPublicProfile } from "@/apis/publicProfile";

describe("public profile rule", () => {
  it.each([
    ["a member", { identity_mode: "avatar" as const, is_verified_professional: false }, false, false],
    ["a teacher with a published course", { identity_mode: "avatar" as const, is_verified_professional: false }, true, true],
    ["a verified professional", { identity_mode: "avatar" as const, is_verified_professional: true }, false, true],
    ["someone who chose Public name and photo", { identity_mode: "public" as const, is_verified_professional: false }, false, true],
    ["a deleted member", null, false, false],
  ])("%s", (_, who, teaches, expected) => {
    expect(hasPublicProfile(who, teaches)).toBe(expected);
  });
});