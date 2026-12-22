import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LandingPage from "@/pages/LandingPage";
import Professionals from "@/pages/Professionals";
import { trackEvent } from "@/utils/analytics";

const auth = vi.hoisted(() => ({ user: null as { id: string } | null }));

vi.mock("@/utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("@/components/SEO", () => ({ default: () => null }));
vi.mock("@/apis/courses", () => ({ usePublishedCourses: () => ({ data: [] }) }));
vi.mock("@/components/HomePreviews", () => ({ PREVIEWS: {} }));

const open = () =>
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );

describe("landing page", () => {
  beforeEach(() => {
    auth.user = null;
  });

  it("offers exactly three choices, and nothing for content or benefits", () => {
    open();
    expect(screen.getAllByRole("link", { name: /^Learn\b/ })[0]).toHaveAttribute("href", "/courses");
    expect(screen.getAllByRole("link", { name: /^Connect\b/ })[0]).toHaveAttribute("href", "/community");
    expect(screen.getAllByRole("link", { name: /^Explore\b/ })[0]).toHaveAttribute("href", "/care");
    expect(screen.queryByRole("link", { name: /content/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /benefits|discounts/i })).not.toBeInTheDocument();
  });

  it("has a professional band that leads to the professionals page", () => {
    open();
    expect(screen.getByRole("heading", { name: /therapist, teacher or care provider/i })).toBeVisible();
    expect(screen.getByRole("link", { name: /I'm a professional/ })).toHaveAttribute(
      "href",
      "/professionals",
    );
  });

  it("shows one sign-up button when logged out, and none when logged in", () => {
    open();
    expect(screen.getAllByRole("link", { name: "Sign up free" })).toHaveLength(1);
    auth.user = { id: "1" };
    document.body.innerHTML = "";
    open();
    expect(screen.queryByRole("link", { name: "Sign up free" })).not.toBeInTheDocument();
  });

  it("tracks the hero click", () => {
    open();
    fireEvent.click(screen.getByRole("link", { name: "Sign up free" }));
    expect(trackEvent).toHaveBeenCalledWith("cta_click", {
      location: "hero",
      label: "Sign up free",
    });
  });
});

describe("professionals page", () => {
  beforeEach(() => {
    auth.user = null;
  });

  const openPro = () =>
    render(
      <MemoryRouter>
        <Professionals />
      </MemoryRouter>,
    );

  it("renders three choice cards and verification callout", () => {
    openPro();
    expect(screen.getByRole("link", { name: /^Offer sessions\b/ })).toHaveAttribute("href", "/teach");
    expect(screen.getByRole("link", { name: /^Engage\b/ })).toHaveAttribute("href", "/community");
    expect(screen.getByRole("link", { name: /^Claim a care page\b/ })).toHaveAttribute("href", "/professional/apply");
    expect(screen.getByRole("link", { name: "Read how verification works" })).toHaveAttribute(
      "href",
      "/verification",
    );
  });

  it("hides Join free CTA when logged in", () => {
    openPro();
    expect(screen.getByRole("link", { name: /Join free/ })).toHaveAttribute(
      "href",
      "/register?next=%2Fprofessionals",
    );
    auth.user = { id: "1" };
    document.body.innerHTML = "";
    openPro();
    expect(screen.queryByRole("link", { name: /Join free/ })).not.toBeInTheDocument();
  });
});
