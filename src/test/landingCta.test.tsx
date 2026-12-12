import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LandingPage from "@/pages/LandingPage";
import { trackEvent } from "@/utils/analytics";

const auth = vi.hoisted(() => ({ user: null as { id: string } | null }));

vi.mock("@/utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("@/apis/courses", () => ({ usePublishedCourses: () => ({ data: [] }) }));
vi.mock("@/hooks/useDonationLink", () => ({ useDonationLink: () => "#" }));
vi.mock("@/components/HomePreviews", () => ({ PREVIEWS: {} }));
vi.mock("@/components/SEO", () => ({ default: () => null }));

const open = () =>
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );

describe("landing sign-up CTA", () => {
  beforeEach(() => {
    auth.user = null;
  });

  it("shows sign-up in the hero and bottom band when logged out", () => {
    open();
    expect(screen.getAllByRole("link", { name: "Sign up free" })).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Start teaching" })).toBeInTheDocument();
  });

  it("hides sign-up when logged in", () => {
    auth.user = { id: "1" };
    open();
    expect(screen.queryByRole("link", { name: "Sign up free" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My courses" })).toHaveAttribute(
      "href",
      "/courses/my-courses",
    );
  });

  it("tracks the hero click", () => {
    open();
    fireEvent.click(screen.getAllByRole("link", { name: "Sign up free" })[0]);
    expect(trackEvent).toHaveBeenCalledWith("cta_click", {
      location: "hero",
      label: "Sign up free",
    });
  });
});
