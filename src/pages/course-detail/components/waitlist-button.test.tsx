import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WaitlistButton } from "./waitlist-button";

const auth = vi.hoisted(() => ({ user: null as { id: string } | null }));
const service = vi.hoisted(() => ({
  isWaiting: vi.fn(async () => false),
  setWaiting: vi.fn(async () => {}),
}));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("@/services/waitlistService", () => service);
vi.mock("@/services/courseService", () => ({}));
vi.mock("@/services/enrollmentService", () => ({}));
vi.mock("@/lib/supabase", () => ({ supabase: {} }));

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<WaitlistButton courseId="c1" />} />
          <Route path="/login" element={<p>login page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("WaitlistButton", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sends signed out visitors to log in", () => {
    auth.user = null;
    show();
    fireEvent.click(screen.getByRole("button", { name: "Join waitlist" }));
    expect(screen.getByText("login page")).toBeTruthy();
    expect(service.setWaiting).not.toHaveBeenCalled();
  });

  it("joins and then offers to leave", async () => {
    auth.user = { id: "u1" };
    show();
    const join = await screen.findByRole("button", { name: "Join waitlist" });
    await vi.waitFor(() => expect(join).toHaveProperty("disabled", false));
    fireEvent.click(join);
    expect(await screen.findByRole("button", { name: "Leave waitlist" })).toBeTruthy();
    expect(service.setWaiting).toHaveBeenCalledWith("c1", "u1", true);
  });
});
