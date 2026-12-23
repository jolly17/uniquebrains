import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthorName } from "@/components/community/AuthorName";
import DashboardLayout, { DashboardHome } from "@/pages/dashboard";

function Where() {
  const { pathname, search } = useLocation();
  return <p data-testid="where">{pathname + search}</p>;
}

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="*" element={<Where />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

describe("dashboard", () => {
  it("has one menu with every dashboard page", () => {
    open("/dashboard/courses");
    const nav = screen.getByRole("navigation", { name: "Dashboard" });
    const links = [...nav.querySelectorAll("a")].map((a) => [a.textContent, a.getAttribute("href")]);
    expect(links).toEqual([
      ["Courses", "/dashboard/courses"],
      ["Community", "/dashboard/community"],
      ["Care", "/dashboard/care"],
      ["Profile settings", "/dashboard/profile"],
      ["Notification settings", "/dashboard/notifications"],
    ]);
  });

  it.each([
    ["/dashboard", "/dashboard/courses"],
    ["/dashboard?tab=teach", "/dashboard/courses?as=teach"],
    ["/dashboard?tab=saved", "/dashboard/care"],
    ["/dashboard?tab=community", "/dashboard/community"],
  ])("sends %s to %s", (from, to) => {
    open(from);
    expect(screen.getByTestId("where")).toHaveTextContent(to);
  });
});

describe("AuthorName", () => {
  it("links only when the member chose public identity and is not anonymous", () => {
    render(
      <MemoryRouter>
        <AuthorName
          id="u-pub"
          profile={{
            identity_mode: "public",
            public_name: "Dr. Ada",
            is_verified_professional: true,
          }}
        />
        <AuthorName
          id="u-avatar"
          profile={{
            identity_mode: "avatar",
            community_handle: "Calm-Otter",
            is_verified_professional: true,
          }}
        />
        <AuthorName
          id="u-anon"
          anonymous
          profile={{
            identity_mode: "public",
            public_name: "Dr. Hidden",
            is_verified_professional: true,
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Dr. Ada" })).toHaveAttribute("href", "/profile/u-pub");
    expect(screen.queryByRole("link", { name: "Calm-Otter" })).toBeNull();
    expect(screen.getByText("Calm-Otter")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Anonymous" })).toBeNull();
    expect(screen.getByText("Anonymous")).toBeInTheDocument();
  });
});
