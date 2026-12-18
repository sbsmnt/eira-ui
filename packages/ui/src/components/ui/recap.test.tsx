import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { describe, expect, it, vi } from "vitest";
import {
  Recap,
  RecapButton,
  RecapCard,
  RecapChart,
  RecapHeadline,
  RecapNumber,
  RecapRanking,
  RecapSlide,
  useRecap,
} from "./recap";

function Restart() {
  const { restart } = useRecap();
  return <RecapButton onClick={restart}>Start over</RecapButton>;
}

function Example(props: Partial<React.ComponentProps<typeof Recap>>) {
  return (
    <Recap label="Your year" autoplay={false} {...props}>
      <RecapSlide tone="grape" pattern="rings">
        <RecapHeadline>Hello again</RecapHeadline>
      </RecapSlide>
      <RecapSlide tone="sun" pattern="tiles" transition="wipe">
        <RecapNumber value={12480} suffix=" pages" />
      </RecapSlide>
      <RecapSlide tone="ink" pattern="ribbons">
        <Restart />
      </RecapSlide>
    </Recap>
  );
}

/** The slide that's showing, rather than one still leaving. */
const current = () =>
  document.querySelector("[data-slot=recap-slide]:not([inert])")?.getAttribute("aria-label");

const stage = () => document.querySelector("[data-slot=recap-stage]") as HTMLElement;

function tap(x: number) {
  const element = stage();
  element.getBoundingClientRect = () => new DOMRect(0, 0, 300, 500);
  fireEvent.pointerDown(element, { button: 0, clientX: x, clientY: 200 });
  fireEvent.pointerUp(element, { button: 0, clientX: x, clientY: 200 });
}

describe("Recap", () => {
  it("is a named region showing the first slide", () => {
    render(<Example />);
    expect(screen.getByRole("region", { name: "Your year" })).toBeInTheDocument();
    expect(current()).toBe("1 of 3");
    expect(screen.getByRole("heading", { name: "Hello again" })).toBeInTheDocument();
  });

  it("moves with the header's buttons and stops at the ends", async () => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    render(<Example onIndexChange={onIndexChange} />);
    const next = screen.getByRole("button", { name: "Next slide" });
    await user.click(next);
    await user.click(next);
    expect(current()).toBe("3 of 3");
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(next).toHaveFocus();
    await user.click(next);
    expect(onIndexChange.mock.calls).toEqual([[1], [2]]);
  });

  it("moves with the arrow keys, Home and End", () => {
    render(<Example />);
    const region = screen.getByRole("region");
    fireEvent.keyDown(region, { key: "ArrowRight" });
    expect(current()).toBe("2 of 3");
    fireEvent.keyDown(region, { key: "End" });
    expect(current()).toBe("3 of 3");
    fireEvent.keyDown(region, { key: "ArrowLeft" });
    expect(current()).toBe("2 of 3");
    fireEvent.keyDown(region, { key: "Home" });
    expect(current()).toBe("1 of 3");
  });

  it("goes on from a tap on the right and back from one on the left", () => {
    render(<Example />);
    tap(250);
    expect(current()).toBe("2 of 3");
    tap(40);
    expect(current()).toBe("1 of 3");
  });

  it("moves with a swipe", () => {
    render(<Example />);
    fireEvent.pointerDown(stage(), { button: 0, clientX: 250, clientY: 200 });
    fireEvent.pointerUp(stage(), { button: 0, clientX: 120, clientY: 210 });
    expect(current()).toBe("2 of 3");
  });

  it("leaves presses on a slide's own buttons alone, and restarts with useRecap", async () => {
    const user = userEvent.setup();
    render(<Example defaultIndex={2} />);
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(current()).toBe("1 of 3");
    expect(screen.getByRole("region")).toHaveFocus();
  });

  it("plays through by itself and then offers to play again", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Example autoplay duration={0.15} onFinish={onFinish} />);
    const again = await screen.findByRole("button", { name: "Play again" }, { timeout: 3000 });
    expect(current()).toBe("3 of 3");
    expect(onFinish).toHaveBeenCalledTimes(1);
    await user.click(again);
    expect(current()).toBe("1 of 3");
  });

  it("stays put while paused", async () => {
    const user = userEvent.setup();
    render(<Example autoplay duration={0.4} />);
    await user.click(screen.getByRole("button", { name: "Pause" }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
    expect(current()).toBe("1 of 3");
    await user.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(current()).toBe("2 of 3"), { timeout: 2000 });
  });

  it("doesn't play by itself with reduced motion", async () => {
    render(
      <MotionConfig reducedMotion="always">
        <Example autoplay duration={0.1} />
      </MotionConfig>,
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    expect(current()).toBe("1 of 3");
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
  });

  it("can be controlled, and hands out its element", () => {
    const ref = { current: null as HTMLElement | null };
    const { rerender } = render(<Example index={0} ref={ref} />);
    expect(ref.current).toBe(screen.getByRole("region"));
    fireEvent.keyDown(screen.getByRole("region"), { key: "ArrowRight" });
    expect(current()).toBe("1 of 3");
    rerender(<Example index={1} ref={ref} />);
    expect(current()).toBe("2 of 3");
  });
});

describe("Recap's parts", () => {
  it("gives screen readers the final number while it counts up", async () => {
    render(<Example defaultIndex={1} />);
    const number = document.querySelector("[data-slot=recap-number]") as HTMLElement;
    expect(number.querySelector(".sr-only")).toHaveTextContent("12,480 pages");
    await waitFor(
      () => expect(number.querySelector("[aria-hidden]")).toHaveTextContent("12,480 pages"),
      { timeout: 4000 },
    );
  });

  it("lists rankings, charts and stats as text", () => {
    render(
      <Recap label="Parts" autoplay={false}>
        <RecapSlide>
          <RecapRanking
            items={[
              { label: "Essays", value: 8 },
              { label: "Poetry", detail: "6 books" },
            ]}
          />
          <RecapChart
            data={[
              { label: "July", value: 10 },
              { label: "August", value: 30 },
            ]}
            formatValue={(value) => `${value} km`}
          />
          <RecapCard title="2026" stats={[{ label: "Books", value: "47" }]} />
        </RecapSlide>
      </Recap>,
    );
    const items = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(items[0]).toContain("Essays8");
    expect(items[1]).toContain("Poetry6 books");
    expect(screen.getByText("August: 30 km")).toBeInTheDocument();
    expect(screen.getByText("Books").tagName).toBe("DT");
  });

  it.each(["bar", "line", "area", "donut"] as const)(
    "draws a %s chart with every value as text",
    (type) => {
      render(
        <Recap label="Parts" autoplay={false}>
          <RecapSlide>
            <RecapChart
              type={type}
              data={[
                { label: "Road", value: 0.2 },
                { label: "Trail", value: 0.7 },
                { label: "Track", value: 0 },
              ]}
              formatValue={(value) => `${value * 100}%`}
            />
          </RecapSlide>
        </Recap>,
      );
      const chart = document.querySelector("[data-slot=recap-chart]") as HTMLElement;
      expect(chart).toHaveAttribute("data-type", type);
      const items = screen.getAllByRole("listitem").map((item) => item.textContent);
      expect(items).toHaveLength(3);
      expect(items[0]).toMatch(/Road:? 20%/);
      expect(items[1]).toMatch(/Trail:? 70%/);
      // The biggest value is also written on the chart itself.
      expect(screen.getAllByText("70%").length).toBeGreaterThan(0);
      expect(chart.innerHTML).not.toContain("NaN");
    },
  );

  it("copes with a chart that has no data", () => {
    for (const type of ["bar", "line", "area", "donut"] as const) {
      const { unmount } = render(
        <Recap label="Parts" autoplay={false}>
          <RecapSlide>
            <RecapChart type={type} data={[]} />
          </RecapSlide>
        </Recap>,
      );
      expect(document.querySelector("[data-slot=recap-chart]")?.innerHTML).not.toContain("NaN");
      unmount();
    }
  });
});
