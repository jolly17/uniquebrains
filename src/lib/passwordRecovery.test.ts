import { beforeEach, describe, expect, it, vi } from "vitest";

import { isRecoveryPending, startRecovery } from "./passwordRecovery";

describe("password recovery flag", () => {
  let stored: string | null;
  beforeEach(() => {
    stored = null;
    vi.mocked(localStorage.getItem).mockImplementation(() => stored);
    vi.mocked(localStorage.setItem).mockImplementation((_, v) => void (stored = v));
    vi.mocked(localStorage.removeItem).mockImplementation(() => void (stored = null));
    vi.useFakeTimers();
  });

  it("is pending right after a reset is requested", () => {
    startRecovery();
    vi.advanceTimersByTime(59 * 60 * 1000);
    expect(isRecoveryPending()).toBe(true);
  });

  it("expires after an hour and is removed", () => {
    startRecovery();
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(isRecoveryPending()).toBe(false);
    expect(stored).toBeNull();
  });

  it("ignores the old flag without a time", () => {
    stored = "true";
    expect(isRecoveryPending()).toBe(false);
  });
});
