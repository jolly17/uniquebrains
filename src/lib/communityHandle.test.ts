import { describe, expect, it } from "vitest";

import {
  generateCommunityHandle,
  getHandleCooldownEnd,
  isSafeJoinedHandle,
  isValidHandleFormat,
} from "./communityHandle";

describe("communityHandle", () => {
  it("blocks pairs whose joined form contains a blocked substring", () => {
    expect(isSafeJoinedHandle("Steady", "Kettle")).toBe(false);
    expect(isSafeJoinedHandle("Gentle", "Otter")).toBe(true);
  });

  it("generates valid handles that pass the joined-word blocklist", () => {
    for (let i = 0; i < 50; i++) {
      const handle = generateCommunityHandle();
      expect(isValidHandleFormat(handle)).toBe(true);
      const [adj, noun] = handle.split("-");
      expect(isSafeJoinedHandle(adj, noun)).toBe(true);
    }
  });

  it("computes the 90-day cooldown date", () => {
    const recent = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
    expect(getHandleCooldownEnd(recent)).not.toBeNull();

    const old = new Date(Date.now() - 95 * 24 * 60 * 60 * 1000).toISOString();
    expect(getHandleCooldownEnd(old)).toBeNull();
  });
});
