import { act, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Logo, LogoCloud } from "@/components/ui/logo-cloud";

const logos: Logo[] = ["Harbour", "Fern", "Lantern", "Tidal", "Quarry"].map((name) => ({
  id: name,
  name,
  logo: <svg data-testid={name} aria-hidden="true" />,
  href: `#${name}`,
}));

describe("LogoCloud", () => {
  it("names each logo, and links the ones with somewhere to go", () => {
    render(<LogoCloud label="Friends" logos={[...logos, { id: "crumb", name: "Crumb" }]} />);
    expect(screen.getByRole("region", { name: "Friends" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fern" })).toHaveAttribute("href", "#Fern");
    expect(screen.getByText("Crumb")).toBeVisible();
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });

  describe("taking turns", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });
    const places = (root: HTMLElement) =>
      root.querySelector("[data-slot=logo-cloud] > [aria-hidden]") as HTMLElement;

    it("lists them all for screen readers, and brings everyone up in turn", () => {
      const { container } = render(
        <LogoCloud label="Friends" layout="swap" places={3} every={1} logos={logos} />,
      );
      expect(screen.getAllByRole("listitem")).toHaveLength(5);
      expect(within(places(container)).queryByTestId("Tidal")).toBeNull();
      const seen = new Set<string>();
      for (let turn = 0; turn < 5; turn++) {
        act(() => {
          vi.advanceTimersByTime(1000);
        });
        for (const svg of places(container).querySelectorAll("svg")) {
          seen.add(svg.dataset.testid ?? "");
        }
      }
      expect(seen.size).toBe(5);
    });

    it("holds still when paused", () => {
      const { container } = render(
        <LogoCloud label="Friends" layout="swap" places={3} every={1} logos={logos} paused />,
      );
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(within(places(container)).queryByTestId("Tidal")).toBeNull();
    });

    it("shows everyone when there's room, or nothing should move", () => {
      const { unmount } = render(
        <LogoCloud label="Friends" layout="swap" places={5} logos={logos} />,
      );
      expect(screen.getAllByRole("link")).toHaveLength(5);
      unmount();
      render(
        <MotionConfig reducedMotion="always">
          <LogoCloud label="Friends" layout="swap" places={3} logos={logos} />
        </MotionConfig>,
      );
      expect(screen.getAllByRole("link")).toHaveLength(5);
    });
  });
});
