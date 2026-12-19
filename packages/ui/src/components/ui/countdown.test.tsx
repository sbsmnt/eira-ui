import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Countdown, splitTime } from "@/components/ui/countdown";

const NOW = new Date("2027-01-10T12:00:00Z").getTime();
const SECOND = 1000;
const DAY = 86_400 * SECOND;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});
const pass = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

describe("splitTime", () => {
  it("splits seconds over the units", () => {
    expect(splitTime(90_061).map(({ value }) => value)).toEqual([1, 1, 1, 1]);
  });

  it("gives the first unit what the missing ones would hold", () => {
    expect(splitTime(50 * 3600, ["minutes", "hours"])).toEqual([
      { unit: "hours", value: 50 },
      { unit: "minutes", value: 0 },
    ]);
  });

  it("only says nothing's left when it's over", () => {
    expect(splitTime(1, ["days"])).toEqual([{ unit: "days", value: 1 }]);
    expect(splitTime(0, ["days"])).toEqual([{ unit: "days", value: 0 }]);
    expect(splitTime(-5, ["seconds"])).toEqual([{ unit: "seconds", value: 0 }]);
  });
});

describe("Countdown", () => {
  it("starts as dashes on the server", () => {
    expect(renderToString(<Countdown to={NOW + DAY} />)).toContain("–");
  });

  it("says what's left in words, to the minute", () => {
    render(<Countdown to={NOW + 2 * DAY + 3 * 3600 * SECOND + 5 * SECOND} label="Doors open in" />);
    expect(screen.getByRole("timer")).toHaveTextContent("Doors open in: 2 days, 3 hours");
  });

  it("counts, then gives way to what's inside, once", () => {
    const onEnd = vi.fn();
    render(
      <Countdown to={NOW + 3 * SECOND} units={["seconds"]} variant="text" onEnd={onEnd}>
        Open
      </Countdown>,
    );
    expect(screen.getByRole("timer")).toHaveTextContent("3");
    pass(1000);
    expect(screen.getByRole("timer")).toHaveTextContent("2");
    expect(onEnd).not.toHaveBeenCalled();
    pass(2000);
    expect(screen.getByRole("status")).toHaveTextContent("Open");
    pass(5000);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("doesn't celebrate something that was already over, or a date it can't read", () => {
    const onEnd = vi.fn();
    const { rerender } = render(
      <Countdown to={NOW - DAY} onEnd={onEnd}>
        Open
      </Countdown>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Open");
    rerender(
      <Countdown to="soon" onEnd={onEnd}>
        Open
      </Countdown>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Open");
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("leaves out empty days and hours with trim", () => {
    render(<Countdown to={NOW + 90 * SECOND} trim variant="roll" />);
    expect(screen.queryByText("days")).not.toBeInTheDocument();
    expect(screen.queryByText("hours")).not.toBeInTheDocument();
    expect(screen.getByText("minute")).toBeInTheDocument();
    expect(screen.getByText("seconds")).toBeInTheDocument();
  });

  it("names the units in other languages", () => {
    render(<Countdown to={NOW + 3 * DAY} locale="pt-PT" variant="roll" />);
    expect(screen.getByText("dias")).toBeInTheDocument();
  });
});
