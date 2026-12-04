import fc from "fast-check";
import { describe, expect, it } from "vitest";

describe("Testing Framework Verification", () => {
  it("should run basic unit tests", () => {
    expect(1 + 1).toBe(2);
  });

  it("should run property-based tests with fast-check", () => {
    fc.assert(fc.property(fc.integer(), fc.integer(), (a, b) => a + b === b + a));
  });
});
