import { describe, expect, it } from "vitest";

import { courseDetailsSchema } from "@/schema/course";

import { formatPrice, requestExpiry } from "./pricing";

const draft = {
  title: "t",
  description: "d",
  category: "",
  ageGroup: "",
  enrollmentLimit: "",
  sessionDuration: "",
  sessionTime: "",
  selectedDays: [],
  timezone: "",
  meetingLink: "",
  endDate: "",
  frequency: "",
  currency: "INR",
};

describe("pricing", () => {
  it("shows free or the price in its currency", () => {
    expect(formatPrice(0, "INR")).toBe("Free");
    expect(formatPrice(500, "INR")).toBe("₹500");
    expect(formatPrice(12.5, "GBP")).toBe("£12.50");
  });

  it("cancels a week after asking", () => {
    expect(requestExpiry("2026-12-14T12:00:00Z")).toBe("Dec 21, 2026");
  });

  it("needs payment details only when there is a price", () => {
    const ok = (price: number, paymentInstructions: string) =>
      courseDetailsSchema.safeParse({ ...draft, price, paymentInstructions }).success;
    expect(ok(0, "")).toBe(true);
    expect(ok(500, "  ")).toBe(false);
    expect(ok(500, "UPI me@bank")).toBe(true);
    expect(ok(-1, "x")).toBe(false);
  });
});
