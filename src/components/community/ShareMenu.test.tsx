import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ShareMenu } from "@/components/community/ShareMenu";

vi.mock("@/utils/analytics", () => ({ trackEvent: vi.fn() }));

describe("ShareMenu", () => {
  const originalShare = navigator.share;
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    Object.defineProperty(navigator, "share", { value: originalShare, configurable: true });
    Object.defineProperty(window, "matchMedia", { value: originalMatchMedia, configurable: true });
  });

  it("uses navigator.share directly on coarse-pointer touch devices", () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: shareMock, configurable: true });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: () => ({ matches: true }),
    });

    render(<ShareMenu url="https://uniquebrains.org/q/1" text="Helpful thread" type="question" />);
    fireEvent.click(screen.getByRole("button", { name: /Share/i }));

    expect(shareMock).toHaveBeenCalledWith({
      title: "Helpful thread",
      text: "Helpful thread",
      url: "https://uniquebrains.org/q/1",
    });
    expect(screen.queryByRole("button", { name: "Copy link" })).not.toBeInTheDocument();
  });

  it("falls back to popover menu on desktop pointers", () => {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: () => ({ matches: false }),
    });

    render(<ShareMenu url="https://uniquebrains.org/q/1" text="Helpful thread" type="question" />);
    fireEvent.click(screen.getByRole("button", { name: /Share/i }));

    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });
});
