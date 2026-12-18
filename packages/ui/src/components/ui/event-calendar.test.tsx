import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { type CalendarEvent, EventCalendar, layoutColumns } from "./event-calendar";

// Wednesday, 16 December 2026, 10:00.
const now = new Date(2026, 11, 16, 10, 0);
const at = (day: number, hours: number, minutes = 0) => new Date(2026, 11, day, hours, minutes);

const events: CalendarEvent[] = [
  { id: "a", title: "Standup", start: at(14, 9, 30), end: at(14, 9, 45), color: "slate" },
  { id: "b", title: "Design review", start: at(16, 11), end: at(16, 12), location: "Studio" },
  { id: "c", title: "Interview", start: at(16, 11, 30), end: at(16, 12, 30), color: "amber" },
  { id: "d", title: "Offsite", start: at(17, 0), end: at(19, 0), allDay: true, color: "green" },
];

function setup(props: Partial<React.ComponentProps<typeof EventCalendar>> = {}) {
  const onEventChange = vi.fn();
  const utils = render(
    <EventCalendar
      events={events}
      onEventChange={onEventChange}
      now={now}
      locale="en-US"
      weekStartsOn={1}
      {...props}
    />,
  );
  return { ...utils, onEventChange };
}

describe("layoutColumns", () => {
  it("puts overlapping events side by side and leaves the rest full width", () => {
    const placed = layoutColumns(events.slice(0, 3));
    expect(placed.get("a")).toEqual({ column: 0, columns: 1 });
    expect(placed.get("b")).toEqual({ column: 0, columns: 2 });
    expect(placed.get("c")).toEqual({ column: 1, columns: 2 });
  });

  it("reuses a column once its event has ended", () => {
    const placed = layoutColumns([
      { id: "x", title: "", start: at(1, 9), end: at(1, 11) },
      { id: "y", title: "", start: at(1, 9, 30), end: at(1, 10) },
      { id: "z", title: "", start: at(1, 10), end: at(1, 10, 30) },
    ]);
    expect(placed.get("z")).toEqual({ column: 1, columns: 2 });
  });
});

describe("EventCalendar", () => {
  it("shows the week with its events, all-day events and today", () => {
    setup();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/Dec 14\s*–\s*20, 2026/);
    expect(
      screen.getByRole("button", { name: "Design review, 11:00 AM – 12:00 PM, Studio" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Offsite, all day" })).toHaveLength(2);
    expect(document.querySelector("[data-slot=event-calendar-now]")).not.toBeNull();
    expect(screen.getByRole("button", { name: "week" })).toHaveAttribute("aria-pressed", "true");
  });

  it("steps between weeks and back to today", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Next week" }));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/Dec 21\s*–\s*27, 2026/);
    // The old week slides out before it leaves.
    await waitFor(() => expect(screen.queryByRole("button", { name: /Design review/ })).toBeNull());
    await user.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/Dec 14\s*–\s*20, 2026/);
  });

  it("switches to the month and day views", async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();
    setup({ onViewChange });
    await user.click(screen.getByRole("button", { name: "month" }));
    expect(onViewChange).toHaveBeenCalledWith("month");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("December 2026");
    // A date opens in the day view.
    await user.click(screen.getByRole("button", { name: /Wednesday, December 16, 2 events/ }));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Wednesday, December 16, 2026",
    );
  });

  it("shows the first events of a busy day and links to the rest", async () => {
    const user = userEvent.setup();
    const busy: CalendarEvent[] = Array.from({ length: 5 }, (_, i) => ({
      id: `e${i}`,
      title: `Event ${i}`,
      start: at(10, 9 + i),
      end: at(10, 10 + i),
    }));
    setup({ events: busy, defaultView: "month" });
    expect(screen.getAllByRole("button", { name: /^Event \d/ })).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "3 more" }));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Thursday, December 10, 2026",
    );
  });

  it("moves a focused event with Alt and the arrow keys, and announces it", () => {
    const { onEventChange } = setup();
    const review = screen.getByRole("button", { name: /^Design review/ });
    fireEvent.keyDown(review, { key: "ArrowDown", altKey: true });
    expect(onEventChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "b", start: at(16, 11, 15), end: at(16, 12, 15) }),
    );
    fireEvent.keyDown(review, { key: "ArrowRight", altKey: true });
    expect(onEventChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "b", start: at(17, 11), end: at(17, 12) }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(/Design review: Thursday, December 17/);
  });

  it("changes an event's length with Alt+Shift", () => {
    const { onEventChange } = setup();
    fireEvent.keyDown(screen.getByRole("button", { name: /^Design review/ }), {
      key: "ArrowUp",
      altKey: true,
      shiftKey: true,
    });
    expect(onEventChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "b", start: at(16, 11), end: at(16, 11, 45) }),
    );
  });

  it("moves events by days and weeks in the month view", () => {
    const { onEventChange } = setup({ defaultView: "month" });
    const chip = screen.getByRole("button", { name: "Design review, 11:00 AM" });
    fireEvent.keyDown(chip, { key: "ArrowDown", altKey: true });
    expect(onEventChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "b", start: at(23, 11), end: at(23, 12) }),
    );
  });

  it("doesn't move anything when read-only", () => {
    render(<EventCalendar events={events} now={now} weekStartsOn={1} />);
    const review = screen.getByRole("button", { name: /^Design review/ });
    expect(review).not.toHaveAttribute("aria-keyshortcuts");
    fireEvent.keyDown(review, { key: "ArrowDown", altKey: true });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(document.querySelector("[data-slot=event-calendar-resize]")).toBeNull();
  });

  it("opens an event on click and reports clicks on empty time", async () => {
    const user = userEvent.setup();
    const onEventClick = vi.fn();
    const onSlotClick = vi.fn();
    setup({ onEventClick, onSlotClick, defaultView: "day" });
    await user.click(screen.getByRole("button", { name: /^Interview/ }));
    expect(onEventClick).toHaveBeenCalledWith(expect.objectContaining({ id: "c" }));
    const day = document.querySelector("[data-slot=event-calendar-day]") as HTMLElement;
    fireEvent.click(day, { clientY: 0 });
    expect(onSlotClick).toHaveBeenCalledWith(at(16, 0));
  });

  it("limits the switcher to the views given", () => {
    setup({ views: ["day", "week"] });
    const group = screen.getByRole("group", { name: "View" });
    expect(
      within(group)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["day", "week"]);
  });
});
