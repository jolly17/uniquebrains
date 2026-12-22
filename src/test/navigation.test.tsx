import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { SECTIONS } from "@/lib/sections";
import { SiteFooter } from "@/partials/SiteFooter";

vi.mock("@/lib/consent", () => ({ showCookieSettings: vi.fn() }));

describe("navigation", () => {
  it("keeps only the three home choices in the header list", () => {
    expect(SECTIONS.filter((s) => s.home).map((s) => s.id)).toEqual([
      "courses",
      "community",
      "care",
    ]);
  });

  it("puts content, benefits and the professionals page in the footer", () => {
    render(
      <MemoryRouter>
        <SiteFooter />
      </MemoryRouter>,
    );
    const footer = screen.getByRole("navigation", { name: "Footer" });
    expect(within(footer).getByRole("link", { name: "Content and resources" })).toHaveAttribute(
      "href",
      "/content",
    );
    expect(within(footer).getByRole("link", { name: "Benefits and discounts" })).toHaveAttribute(
      "href",
      "/benefits",
    );
    expect(within(footer).getByRole("link", { name: "For professionals" })).toHaveAttribute(
      "href",
      "/professionals",
    );
  });
});
