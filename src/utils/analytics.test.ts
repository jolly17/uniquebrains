import { describe, expect, it } from "vitest";

import { cleanPath, initAnalytics, scrub, setAnalyticsConsent } from "./analytics";

describe("analytics", () => {
  it("scrubs emails, numbers and known names", () => {
    expect(scrub("art a@b.com +91 98765 43210")).toBe("art [email] [number]");
    expect(scrub("Priya drawing", ["Priya Shah"])).toBe("[name] drawing");
  });

  it("drops search text and auth codes from paths", () => {
    expect(cleanPath("/courses", "?q=sam&category=art")).toBe("/courses?category=art");
    expect(cleanPath("/auth/callback", "?code=abc")).toBe("/auth/callback");
  });

  it("sends the first page view once, after consent", () => {
    initAnalytics();
    const views = () =>
      window.dataLayer!.filter((a) => Array.from(a as ArrayLike<unknown>)[1] === "page_view");
    setAnalyticsConsent(false);
    expect(views()).toHaveLength(0);
    setAnalyticsConsent(true);
    setAnalyticsConsent(true);
    expect(views()).toHaveLength(1);
  });
});
