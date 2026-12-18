import { render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { describe, expect, it } from "vitest";
import { AuroraBackground } from "@/components/ui/aurora-background";

const lights = () => [...document.querySelectorAll<HTMLElement>("[data-slot=aurora-light]")];

describe("AuroraBackground", () => {
  it("keeps the light behind the content and away from screen readers", () => {
    render(
      <AuroraBackground>
        <h1>Hello</h1>
      </AuroraBackground>,
    );
    expect(screen.getByRole("heading").closest("[aria-hidden]")).toBeNull();
    expect(lights().length).toBeGreaterThan(0);
    for (const light of lights()) expect(light.closest("[aria-hidden=true]")).not.toBeNull();
  });

  it("uses your colours in turn", () => {
    render(<AuroraBackground variant="horizon" colors={["red", "blue"]} />);
    const colours = lights().map(({ style }) => /red|blue/.exec(style.backgroundImage)?.[0]);
    expect(colours).toEqual(["red", "blue", "red"]);
  });

  it("goes faster, and can be held still", () => {
    const { rerender } = render(<AuroraBackground speed={1} />);
    const time = () =>
      Number.parseFloat(/([\d.]+)s/.exec(lights()[0]?.style.animation ?? "")?.[1] ?? "");
    const normal = time();
    rerender(<AuroraBackground speed={2} paused />);
    expect(time()).toBeCloseTo(normal / 2);
    expect(lights()[0]?.style.animationPlayState).toBe("paused");
  });

  it("stays still with reduced motion", () => {
    render(
      <MotionConfig reducedMotion="always">
        <AuroraBackground />
      </MotionConfig>,
    );
    for (const light of lights()) expect(light.style.animation).toBe("");
  });
});
