import { describe, expect, it, vi } from "vitest";

import { safeNext } from "./auth";

vi.mock("@/lib/supabase", () => ({ supabase: {} }));

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/courses/abc?tab=about")).toBe("/courses/abc?tab=about");
  });

  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/..//evil.com", ""])(
    "drops %j",
    (next) => expect(safeNext(next)).toBeNull(),
  );
});
