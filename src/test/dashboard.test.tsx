import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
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
