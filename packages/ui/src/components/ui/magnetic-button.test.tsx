import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Magnetic, MagneticButton } from "@/components/ui/magnetic-button";

// A button 100 wide and 40 high, in the top left corner.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 40));
});
afterEach(() => vi.restoreAllMocks());

const point = (clientX: number, clientY: number, pointerType = "mouse") =>
  act(() => {
    const event = new MouseEvent("pointermove", { clientX, clientY });
    window.dispatchEvent(Object.assign(event, { pointerType }));
  });
const moved = () =>
  document.querySelector<HTMLElement>("[data-slot=magnetic] > span")?.style.transform;
const settle = () => new Promise((done) => setTimeout(done, 100));

describe("MagneticButton", () => {
  it("follows the pointer over it, and springs back when it leaves", async () => {
    render(<MagneticButton strength={0.5}>Go</MagneticButton>);
    point(90, 20);
    await waitFor(() => expect(moved()).toBe("translateX(20px)"), { timeout: 4000 });
    point(500, 500);
    await waitFor(() => expect(moved()).toBe("none"), { timeout: 4000 });
  });

  it("pulls less from further away", async () => {
    render(
      <MagneticButton strength={0.5} range={40}>
        Go
      </MagneticButton>,
    );
    // 20 past the edge is half the range, so half the strength: 70 × 0.25.
    point(120, 20);
    await waitFor(() => expect(moved()).toBe("translateX(17.5px)"), { timeout: 4000 });
    fireEvent.pointerLeave(document.documentElement);
    await waitFor(() => expect(moved()).toBe("none"), { timeout: 4000 });
  });

  it("stays still for touch, when disabled and with reduced motion", async () => {
    const { rerender } = render(<MagneticButton>Go</MagneticButton>);
    point(90, 20, "touch");
    await settle();
    expect(moved()).toBe("none");
    rerender(<MagneticButton disabled>Go</MagneticButton>);
    point(90, 20);
    await settle();
    expect(moved()).toBe("none");
    rerender(
      <MotionConfig reducedMotion="always">
        <MagneticButton>Go</MagneticButton>
      </MotionConfig>,
    );
    point(90, 20);
    await settle();
    expect(moved()).toBe("none");
  });

  it("is still a button", async () => {
    const onClick = vi.fn();
    render(<MagneticButton onClick={onClick}>Go</MagneticButton>);
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Magnetic", () => {
  it("moves whatever is in it", async () => {
    render(
      <Magnetic strength={1}>
        <a href="/about">About</a>
      </Magnetic>,
    );
    point(60, 30);
    await waitFor(() => expect(moved()).toBe("translateX(10px) translateY(10px)"), {
      timeout: 4000,
    });
  });
});
