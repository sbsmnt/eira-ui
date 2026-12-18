import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  LimitMeter,
  LimitNotice,
  LockedFeature,
  limitLevel,
  PlanLimits,
} from "@/components/ui/plan-limits";

// jsdom has none, and the bars wait for it to fill.
beforeAll(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterAll(() => {
  vi.unstubAllGlobals();
});

describe("limitLevel", () => {
  it.each([
    [0, 10, "fine"],
    [7.9, 10, "fine"],
    [8, 10, "close"],
    [10, 10, "full"],
    [11, 10, "over"],
    [0, 0, "full"],
    [900, null, "fine"],
  ])("%s of %s is %s", (used, max, level) => {
    expect(limitLevel(used, max)).toBe(level);
  });
});

describe("LimitMeter", () => {
  it("says what's left, without stray decimals", () => {
    render(<LimitMeter label="Storage" used={0.1 + 0.2} max={1} unit="GB" />);
    const meter = screen.getByRole("meter", { name: "Storage" });
    expect(meter).toHaveAttribute("aria-valuetext", "0.3 of 1 GB. 0.7 GB left");
  });

  it("counts what's about to be added", () => {
    const { rerender } = render(<LimitMeter label="Storage" used={6} max={10} adding={3} />);
    expect(screen.getByText("1 left after this")).toBeInTheDocument();
    rerender(<LimitMeter label="Storage" used={6} max={10} adding={5} />);
    expect(screen.getByText("1 too many")).toBeInTheDocument();
  });

  it("has no bar without a limit", () => {
    render(<LimitMeter label="Guests" used={23} max={null} />);
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
    expect(screen.getByText("No limit")).toBeInTheDocument();
  });
});

describe("PlanLimits", () => {
  const projects = { id: "projects", label: "Projects", max: 5 };
  const seats = { id: "seats", label: "Seats", max: 10 };

  it("sums up what needs attention", () => {
    const { rerender } = render(
      <PlanLimits
        plan="Starter"
        limits={[
          { ...projects, used: 5 },
          { ...seats, used: 9 },
        ]}
      />,
    );
    expect(screen.getByRole("region", { name: "Starter plan" })).toBeInTheDocument();
    expect(screen.getByText("No room left: Projects")).toBeInTheDocument();
    rerender(
      <PlanLimits
        plan="Starter"
        limits={[
          { ...projects, used: 4 },
          { ...seats, used: 9 },
        ]}
      />,
    );
    expect(screen.getByText("Running low: Projects and Seats")).toBeInTheDocument();
    rerender(<PlanLimits plan="Starter" limits={[{ ...projects, used: 1 }]} />);
    expect(screen.getByText("Plenty left of everything")).toBeInTheDocument();
  });
});

describe("LimitNotice", () => {
  const notice = (used: number) => <LimitNotice label="Seats" used={used} max={10} dismissible />;

  it("speaks up when it's close, and again when it's worse", async () => {
    const { rerender } = render(notice(5));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(notice(8));
    expect(screen.getByText("You've used 8 of your 10 seats.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Put this away" }));
    await waitFor(() => expect(screen.getByRole("status")).toBeEmptyDOMElement());
    rerender(notice(9));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(notice(10));
    expect(screen.getByText("You've used all of your 10 seats.")).toBeInTheDocument();
    rerender(notice(12));
    expect(screen.getByText("You're 2 over your 10 seats.")).toBeInTheDocument();
  });
});

describe("LockedFeature", () => {
  it("keeps what's inside out of reach until it's unlocked", async () => {
    const feature = (locked: boolean) => (
      <LockedFeature locked={locked} title="Reports">
        <button type="button">Export</button>
      </LockedFeature>
    );
    const { rerender } = render(feature(true));
    expect(screen.getByText("Reports")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Export" })).not.toBeInTheDocument();
    rerender(feature(false));
    expect(screen.getByRole("button", { name: "Export" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Reports")).not.toBeInTheDocument());
  });
});
