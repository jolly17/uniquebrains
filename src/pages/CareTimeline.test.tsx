import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import CareTimeline from "@/pages/CareTimeline";

vi.mock("@/components/SEO", () => ({ default: () => null }));
vi.mock("@/components/page/PageField", () => ({ PageField: () => null }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: null }) }));

describe("CareTimeline", () => {
  it("moves 'You are here' when tapping stage buttons", () => {
    render(
      <MemoryRouter>
        <CareTimeline />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("You are here")).toHaveLength(1);
    const stage1 = screen.getByRole("button", { name: /Mark stage 1: Diagnosis/i });
    const stage3 = screen.getByRole("button", { name: /Mark stage 3: Education/i });
    expect(stage1).toHaveAttribute("aria-pressed", "true");
    expect(stage3).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(stage3);

    expect(stage1).toHaveAttribute("aria-pressed", "false");
    expect(stage3).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByText("You are here")).toHaveLength(1);
  });

  it("supports tapping 'I'm here' on unselected stages", () => {
    render(
      <MemoryRouter>
        <CareTimeline />
      </MemoryRouter>,
    );

    const buttons = screen.getAllByRole("button", { name: "I'm here" });
    expect(buttons).toHaveLength(6);

    fireEvent.click(buttons[0]);

    const stage2 = screen.getByRole("button", { name: /Mark stage 2: Therapies/i });
    expect(stage2).toHaveAttribute("aria-pressed", "true");
  });
});
