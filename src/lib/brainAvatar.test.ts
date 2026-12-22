import { describe, expect, it } from "vitest";

import {
  PRESETS,
  brainAvatarAlt,
  buildBrainAvatar,
  isValidBrainAvatar,
  parseBrainAvatar,
  randomBrainAvatar,
} from "./brainAvatar";

describe("brainAvatar", () => {
  it("parses and builds valid avatar keys", () => {
    const key = "brain-2-1-0-3";
    const parsed = parseBrainAvatar(key);
    expect(parsed).toEqual({ color: 2, glasses: 1, mood: 0, extra: 3 });
    expect(buildBrainAvatar(parsed!)).toBe(key);
    expect(isValidBrainAvatar(key)).toBe(true);
  });

  it("rejects out-of-range or malformed keys", () => {
    expect(isValidBrainAvatar("brain-8-0-0-0")).toBe(false);
    expect(isValidBrainAvatar("brain-0-4-0-0")).toBe(false);
    expect(isValidBrainAvatar("brain-0-0-6-0")).toBe(false);
    expect(isValidBrainAvatar("brain-0-0-0-4")).toBe(false);
    expect(isValidBrainAvatar("")).toBe(false);
    expect(parseBrainAvatar("invalid")).toBeNull();
  });

  it("generates valid random keys and readable alt text", () => {
    for (let i = 0; i < 20; i++) {
      expect(isValidBrainAvatar(randomBrainAvatar())).toBe(true);
    }
    expect(PRESETS.every((k) => isValidBrainAvatar(k))).toBe(true);
    expect(brainAvatarAlt("brain-0-1-0-0")).toContain("Brain avatar");
  });
});
