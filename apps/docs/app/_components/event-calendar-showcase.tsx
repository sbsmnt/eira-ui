"use client";

import {
  type CalendarEvent,
  EventCalendar,
  type EventColor,
} from "@eira/ui/components/event-calendar";
import { useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

/** A day this week (0 is the week's first day) at a time, so the demo always shows this week. */
function at(dayOffset: number, hours: number, minutes = 0) {
  const today = new Date();
  const monday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - ((today.getDay() + 6) % 7),
  );
  return new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + dayOffset,
    hours,
    minutes,
  );
}

function event(
  id: string,
  title: string,
  day: number,
  from: [number, number],
  to: [number, number],
  color: EventColor,
  location?: string,
): CalendarEvent {
  return { id, title, start: at(day, ...from), end: at(day, ...to), color, location };
}

function weekEvents(): CalendarEvent[] {
  return [
    event("standup-1", "Standup", 0, [9, 30], [9, 45], "slate"),
    event("planning", "Sprint planning", 0, [10, 0], [11, 30], "blue", "Room 2"),
    event("lunch", "Lunch with Sam", 0, [12, 30], [13, 30], "green", "Café Rio"),
    event("standup-2", "Standup", 1, [9, 30], [9, 45], "slate"),
    event("design", "Design review", 1, [11, 0], [12, 0], "violet", "Studio"),
    event("interview", "Interview", 1, [11, 30], [12, 30], "amber"),
    event("focus", "Focus time", 1, [14, 0], [17, 0], "slate"),
    event("standup-3", "Standup", 2, [9, 30], [9, 45], "slate"),
    event("one-on-one", "1:1 with Alex", 2, [15, 0], [15, 30], "blue"),
    event("dentist", "Dentist", 3, [8, 0], [9, 0], "rose"),
    event("standup-4", "Standup", 3, [9, 30], [9, 45], "slate"),
    event("workshop", "Motion workshop", 3, [13, 0], [15, 30], "violet", "Room 1"),
    event("demo", "Demo day", 4, [16, 0], [17, 0], "amber", "Main hall"),
    event("run", "Morning run", 5, [8, 0], [9, 0], "green"),
    {
      id: "offsite",
      title: "Team offsite",
      start: at(2, 0),
      end: at(4, 0),
      allDay: true,
      color: "green",
    },
  ];
}

function useEvents(initial: () => CalendarEvent[]) {
  const [events, setEvents] = useState(initial);
  const change = (next: CalendarEvent) =>
    setEvents((all) => all.map((item) => (item.id === next.id ? next : item)));
  return [events, setEvents, change] as const;
}

function Week() {
  const [events, setEvents, change] = useEvents(weekEvents);
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const next = useRef(1);
  const time = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="grid w-full gap-3">
      <EventCalendar
        events={events}
        onEventChange={(updated) => {
          change(updated);
          setSelected(updated);
        }}
        onEventClick={setSelected}
        onSlotClick={(start) => {
          const created: CalendarEvent = {
            id: `new-${next.current++}`,
            title: "New event",
            start,
            end: new Date(start.getTime() + 60 * 60_000),
            color: "blue",
          };
          setEvents((all) => [...all, created]);
          setSelected(created);
        }}
        className="h-[36rem]"
      />
      <p className="min-h-5 text-center text-sm text-muted-foreground" aria-live="polite">
        {selected
          ? `${selected.title}: ${time.format(selected.start)} – ${time.format(selected.end).split(" ").slice(1).join(" ")}`
          : "Drag an event, stretch it from its bottom edge, or click an empty slot to add one."}
      </p>
    </div>
  );
}

function monthEvents(): CalendarEvent[] {
  const today = new Date();
  const day = (date: number, hours: number, minutes = 0) =>
    new Date(today.getFullYear(), today.getMonth(), date, hours, minutes);
  const list: CalendarEvent[] = [
    { id: "m1", title: "Quarterly review", start: day(3, 10), end: day(3, 12), color: "blue" },
    {
      id: "m2",
      title: "Release 2.0",
      start: day(8, 0),
      end: day(9, 0),
      allDay: true,
      color: "violet",
    },
    { id: "m3", title: "Yoga", start: day(8, 7), end: day(8, 8), color: "green" },
    { id: "m4", title: "Board meeting", start: day(8, 14), end: day(8, 16), color: "amber" },
    { id: "m5", title: "Dinner party", start: day(8, 19, 30), end: day(8, 22), color: "rose" },
    {
      id: "m6",
      title: "Hack week",
      start: day(15, 0),
      end: day(20, 0),
      allDay: true,
      color: "amber",
    },
    { id: "m7", title: "Workshop", start: day(17, 13), end: day(17, 15), color: "violet" },
    {
      id: "m8",
      title: "Flight to Porto",
      start: day(22, 7, 15),
      end: day(22, 8, 30),
      color: "slate",
    },
    { id: "m9", title: "Retro", start: day(26, 16), end: day(26, 17), color: "blue" },
  ];
  return list;
}

function Month() {
  const [events, , change] = useEvents(monthEvents);
  return (
    <EventCalendar
      events={events}
      onEventChange={change}
      defaultView="month"
      className="h-[34rem] w-full"
    />
  );
}

function ReadOnly() {
  const [events] = useState(() => [
    event("r1", "Product sync", 2, [9, 0], [10, 0], "blue", "Room 2"),
    event("r2", "Customer call", 2, [10, 30], [11, 15], "amber", "Phone booth"),
    event("r3", "Brown-bag talk", 2, [12, 0], [13, 0], "green", "Kitchen"),
    event("r4", "Planning poker", 2, [14, 0], [15, 0], "violet", "Room 1"),
    event("r5", "Office hours", 2, [16, 0], [17, 30], "slate", "Room 3"),
  ]);
  return (
    <EventCalendar
      events={events}
      defaultView="day"
      defaultDate={at(2, 0)}
      views={["day", "week"]}
      className="h-[28rem] w-full max-w-xl"
    />
  );
}

export function EventCalendarShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Week"
        description="Drag events to another time or day, snapping to 15 minutes, or stretch them from the bottom edge. Overlapping events sit side by side, and a line marks the current time. From the keyboard, Alt and the arrow keys move a focused event."
        className="block"
      >
        <Week />
      </Demo>
      <Demo
        title="Month"
        description="Up to three events a day, then a link to the rest. Drag an event to another day; click a date to open it in the day view."
        className="block"
      >
        <Month />
      </Demo>
      <Demo
        title="Read-only"
        description="Without onEventChange, events can't be moved. Here views limits the switcher to Day and Week."
      >
        <ReadOnly />
      </Demo>
    </div>
  );
}
