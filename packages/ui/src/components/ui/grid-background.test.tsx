import { fireEvent, render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { describe, expect, it, vi } from "vitest";
import { GridBackground } from "@/components/ui/grid-background";

const glow = () => document.querySelector<HTMLElement>("[data-slot=grid-glow]");
const beams = () => document.querySelectorAll("[data-slot=grid-beam]");

describe("GridBackground", () => {
  it("lights up where the pointer is, until it leaves", () => {
    const onPointerMove = vi.fn();
    render(
      <GridBackground data-testid="grid" onPointerMove={onPointerMove}>
        <button type="button">Go</button>
      </GridBackground>,
    );
    // Over the content counts too.
    fireEvent(
      screen.getByRole("button"),
      new MouseEvent("pointermove", { bubbles: true, clientX: 30, clientY: 12 }),
    );
    expect(glow()?.style.getPropertyValue("--x")).toBe("30px");
    expect(glow()?.style.getPropertyValue("--y")).toBe("12px");
    expect(glow()?.style.opacity).toBe("1");
    expect(onPointerMove).toHaveBeenCalledOnce();
    fireEvent.pointerLeave(screen.getByTestId("grid"));
    expect(glow()?.style.opacity).toBe("0");
  });

  it("sends beams along lines only", () => {
    const { rerender } = render(<GridBackground beams={3} />);
    expect(beams()).toHaveLength(3);
    rerender(<GridBackground beams={3} pattern="dots" />);
    expect(beams()).toHaveLength(0);
  });

  it("is only a grid with reduced motion", () => {
    render(
      <MotionConfig reducedMotion="always">
        <GridBackground beams={3} />
      </MotionConfig>,
    );
    expect(beams()).toHaveLength(0);
    expect(glow()).toBeNull();
  });

  it("can do without the glow", () => {
    render(<GridBackground glow={false} />);
    expect(glow()).toBeNull();
  });
});
