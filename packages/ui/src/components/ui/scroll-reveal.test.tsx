import { act, render, screen, waitFor } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScrollReveal, ScrollRevealGroup } from "@/components/ui/scroll-reveal";

type Entry = { isIntersecting: boolean; boundingClientRect: { bottom: number } };
const watched = new Map<Element, { tell: (entries: Entry[]) => void; threshold: number }>();

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      element?: Element;
      constructor(
        private tell: (entries: Entry[]) => void,
        private options: { threshold: number },
      ) {}
      observe(element: Element) {
        this.element = element;
        watched.set(element, { tell: this.tell, threshold: this.options.threshold });
      }
      disconnect() {
        if (this.element) watched.delete(this.element);
      }
    },
  );
});

afterEach(() => {
  watched.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const scrollTo = (element: Element, isIntersecting = true, bottom = 100) =>
  act(() => watched.get(element)?.tell([{ isIntersecting, boundingClientRect: { bottom } }]));

describe("ScrollReveal", () => {
  it("waits until it's scrolled to, then comes in once", async () => {
    const onReveal = vi.fn();
    render(<ScrollReveal onReveal={onReveal}>Hello</ScrollReveal>);
    const element = screen.getByText("Hello");
    expect(Number(element.style.opacity)).toBeLessThan(0.01);
    scrollTo(element, false);
    expect(onReveal).not.toHaveBeenCalled();
    scrollTo(element);
    expect(onReveal).toHaveBeenCalledOnce();
    expect(watched.has(element)).toBe(false);
    await waitFor(() => expect(element).toHaveStyle({ opacity: "1" }), { timeout: 3000 });
  });

  it("shows what's already been scrolled past", () => {
    render(<ScrollReveal>Hello</ScrollReveal>);
    scrollTo(screen.getByText("Hello"), false, -20);
    expect(screen.getByText("Hello")).toHaveAttribute("data-revealed");
  });

  it("asks for less of something taller than the screen", () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(window.innerHeight * 10);
    render(<ScrollReveal>Long</ScrollReveal>);
    expect(watched.get(screen.getByText("Long"))?.threshold).toBeCloseTo(0.025);
  });

  it("shows straight away where scrolling can't be watched", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(
      <ScrollReveal as="section" aria-label="Plans">
        Hello
      </ScrollReveal>,
    );
    expect(screen.getByRole("region", { name: "Plans" })).toHaveAttribute("data-revealed");
  });

  it("follows one another down the page, whatever order they are reported in", async () => {
    render(
      <ScrollRevealGroup stagger={0.5}>
        <ScrollReveal>First</ScrollReveal>
        <ScrollReveal>Second</ScrollReveal>
      </ScrollRevealGroup>,
    );
    scrollTo(screen.getByText("Second"));
    scrollTo(screen.getByText("First"));
    await waitFor(() =>
      expect(Number(screen.getByText("First").style.opacity)).toBeGreaterThan(0.5),
    );
    expect(Number(screen.getByText("Second").style.opacity)).toBeLessThan(0.01);
  });

  it.each(["flip", "pop", "blur"] as const)("leaves nothing behind after %s", async (effect) => {
    render(<ScrollReveal effect={effect}>Hello</ScrollReveal>);
    const { style } = screen.getByText("Hello");
    const before = [style.transform, style.filter].join(" ");
    expect(before).toMatch(/rotateX|scale|blur/);
    scrollTo(screen.getByText("Hello"));
    await waitFor(
      () => {
        expect(style.opacity).toBe("1");
        for (const left of [style.transform, style.clipPath, style.filter]) {
          expect(["", "none"]).toContain(left);
        }
      },
      { timeout: 4000 },
    );
  });

  it.each(["wipe", "curtain", "iris"] as const)(
    "isn't cut away while %s waits, or the browser would never count it as in view",
    async (effect) => {
      render(<ScrollReveal effect={effect}>Hello</ScrollReveal>);
      const { style } = screen.getByText("Hello");
      expect(style.clipPath).toBe("");
      expect(Number(style.opacity)).toBeLessThan(0.01);
      scrollTo(screen.getByText("Hello"));
      await waitFor(() => expect(style.clipPath).toMatch(/inset|circle/));
      await waitFor(() => expect(style.clipPath).toBe("none"), { timeout: 4000 });
      expect(style.opacity).toBe("1");
    },
  );

  it("only fades with reduced motion", () => {
    render(
      <MotionConfig reducedMotion="always">
        <ScrollReveal effect="wipe">Hello</ScrollReveal>
      </MotionConfig>,
    );
    const { style } = screen.getByText("Hello");
    expect(style.clipPath).toBe("");
    expect(Number(style.opacity)).toBeLessThan(0.01);
  });
});
