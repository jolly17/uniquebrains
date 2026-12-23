import { describe, expect, it } from "vitest";

import { authorName } from "./format";

describe("authorName", () => {
  it("returns Anonymous when anonymous is true", () => {
    expect(
      authorName(true, { first_name: "Ada", last_name: "Lovelace", community_handle: "SunnyOwl42" }),
    ).toBe("Anonymous");
  });

  it("returns Deleted member when profile is missing", () => {
    expect(authorName(false, null)).toBe("Deleted member");
  });

  it("uses community_handle for regular members and avatar-mode professionals", () => {
    expect(
      authorName(false, {
        first_name: "Ada",
        last_name: "Lovelace",
        community_handle: "CalmOtter17",
        identity_mode: "avatar",
        is_verified_professional: true,
        public_name: "Dr. Ada Lovelace",
      }),
    ).toBe("CalmOtter17");
  });

  it("uses public_name for verified professionals in public mode", () => {
    expect(
      authorName(false, {
        first_name: "Ada",
        last_name: "Lovelace",
        community_handle: "CalmOtter17",
        identity_mode: "public",
        is_verified_professional: true,
        public_name: "Dr. Ada Lovelace",
      }),
    ).toBe("Dr. Ada Lovelace");
  });

  it("uses public_name for published teachers in public mode", () => {
    expect(
      authorName(false, {
        first_name: "Ada",
        last_name: "Lovelace",
        community_handle: "CalmOtter17",
        identity_mode: "public",
        is_verified_professional: false,
        public_name: "Ada Lovelace",
      }),
    ).toBe("Ada Lovelace");
  });

  it("falls back to full name when handle is absent", () => {
    expect(authorName(false, { first_name: "Ada", last_name: "Lovelace" })).toBe("Ada Lovelace");
  });
});
