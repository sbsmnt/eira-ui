import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { Gantt, type GanttProps, type GanttTask } from "@/components/ui/gantt";

// Made-up pointers can't be captured.
beforeAll(() => {
  Element.prototype.setPointerCapture = vi.fn();
});

const june = (day: number) => new Date(2026, 5, day);
const plan: GanttTask[] = [
  { id: "a", name: "Design", start: june(1), end: june(5), progress: 50, group: "First" },
  { id: "b", name: "Build", start: june(6), end: june(12), after: ["a"], group: "First" },
  { id: "c", name: "Launch", start: june(15), end: june(15), milestone: true, after: ["b"] },
];

function Editable({ onTaskChange, ...props }: Partial<GanttProps>) {
  const [tasks, setTasks] = React.useState(plan);
  return (
    <Gantt
      label="Plan"
      tasks={tasks}
      onTaskChange={(next) => {
        onTaskChange?.(next);
        setTasks((all) => all.map((task) => (task.id === next.id ? next : task)));
      }}
      {...props}
    />
  );
}
const bar = (name: RegExp) => screen.getByRole("button", { name });
const status = () => screen.getByRole("status").textContent;

describe("Gantt", () => {
  it("names each bar with its dates, progress and what it waits for", () => {
    render(<Gantt label="Plan" tasks={plan} />);
    const names = screen.getAllByRole("img").map((el) => el.getAttribute("aria-label"));
    expect(names).toEqual([
      "Launch, 15 Jun, milestone, after Build",
      "Design, 1 Jun – 5 Jun, 50% done",
      "Build, 6 Jun – 12 Jun, after Design",
    ]);
  });

  it("moves and stretches with the keyboard, and says so", () => {
    const onTaskChange = vi.fn();
    render(<Editable onTaskChange={onTaskChange} />);
    fireEvent.keyDown(bar(/^Build/), { key: "ArrowRight", altKey: true });
    expect(onTaskChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "b", start: june(7), end: june(13) }),
    );
    expect(status()).toBe("Build: 7 Jun – 13 Jun");
    fireEvent.keyDown(bar(/^Build/), { key: "ArrowLeft", altKey: true, shiftKey: true });
    expect(status()).toBe("Build: 7 Jun – 12 Jun");
    fireEvent.keyDown(bar(/^Build/), { key: "ArrowRight" });
    expect(onTaskChange).toHaveBeenCalledTimes(2);
  });

  it("drags by whole days, and a drag isn't a click", () => {
    const onTaskChange = vi.fn();
    const onTaskClick = vi.fn();
    render(<Editable onTaskChange={onTaskChange} onTaskClick={onTaskClick} />);
    const design = bar(/^Design/);
    fireEvent.pointerDown(design, { clientX: 100, button: 0 });
    fireEvent.pointerMove(design, { clientX: 100 + 36 * 2 + 5 });
    expect(bar(/^Design, 3 Jun – 7 Jun/)).toHaveAttribute("data-dragging");
    fireEvent.pointerUp(design, { clientX: 100 + 36 * 2 + 5 });
    fireEvent.click(design);
    expect(onTaskChange).toHaveBeenCalledTimes(1);
    expect(onTaskChange.mock.calls[0]?.[0]).toMatchObject({ start: june(3), end: june(7) });
    expect(onTaskClick).not.toHaveBeenCalled();
    fireEvent.pointerDown(design, { clientX: 100, button: 0 });
    fireEvent.pointerUp(design, { clientX: 100 });
    fireEvent.click(design);
    expect(onTaskClick).toHaveBeenCalledTimes(1);
    expect(onTaskChange).toHaveBeenCalledTimes(1);
  });

  it("stretches from an end, but never to less than a day", () => {
    render(<Editable />);
    const design = bar(/^Design/);
    const edge = design.querySelector("[data-edge=end]") as Element;
    fireEvent.pointerDown(edge, { clientX: 500, button: 0 });
    fireEvent.pointerMove(design, { clientX: 0 });
    fireEvent.pointerUp(design, { clientX: 0 });
    expect(bar(/^Design, 1 Jun, 50%/)).toBeInTheDocument();
  });

  it("puts a bar back with Escape", () => {
    const onTaskChange = vi.fn();
    render(<Editable onTaskChange={onTaskChange} />);
    const design = bar(/^Design/);
    fireEvent.pointerDown(design, { clientX: 0, button: 0 });
    fireEvent.pointerMove(design, { clientX: 200 });
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.pointerUp(design, { clientX: 200 });
    expect(onTaskChange).not.toHaveBeenCalled();
    expect(bar(/^Design, 1 Jun – 5 Jun/)).toBeInTheDocument();
  });

  it("marks a task that starts before what it waits for", () => {
    render(<Editable />);
    expect(document.querySelectorAll("[data-early]")).toHaveLength(0);
    fireEvent.keyDown(bar(/^Build/), { key: "ArrowLeft", altKey: true });
    expect(document.querySelectorAll("[data-early]")).toHaveLength(1);
    expect(status()).toContain("before something it waits for is done");
  });

  it("folds a group, and its arrows with it", async () => {
    render(<Editable />);
    expect(document.querySelectorAll("svg g")).toHaveLength(2);
    const group = screen.getByRole("button", { name: "First" });
    await userEvent.click(group);
    expect(group).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /^Design/ })).not.toBeInTheDocument();
    expect(document.querySelectorAll("svg g")).toHaveLength(0);
  });

  it("changes scale", async () => {
    const onZoomChange = vi.fn();
    render(<Editable onZoomChange={onZoomChange} />);
    expect(screen.getByText("June 2026")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Month" }));
    expect(onZoomChange).toHaveBeenCalledWith("month");
    expect(screen.getByText("2026")).toBeInTheDocument();
    expect(screen.getByText("Jun")).toBeInTheDocument();
  });

  it("copes with no tasks and with dates across a clock change", () => {
    const { rerender } = render(<Gantt label="Plan" tasks={[]} />);
    expect(screen.getByRole("region", { name: "Plan" })).toBeInTheDocument();
    const onTaskChange = vi.fn();
    const task = { id: "x", name: "X", start: new Date(2026, 2, 28), end: new Date(2026, 2, 28) };
    rerender(<Gantt label="Plan" tasks={[task]} onTaskChange={onTaskChange} />);
    fireEvent.keyDown(bar(/^X/), { key: "ArrowRight", altKey: true });
    expect(onTaskChange.mock.calls[0]?.[0].start).toEqual(new Date(2026, 2, 29));
  });
});
