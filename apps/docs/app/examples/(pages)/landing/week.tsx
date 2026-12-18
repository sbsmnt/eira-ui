"use client";

import {
  type CalendarEvent,
  EventCalendar,
  type EventColor,
} from "@eira/ui/components/event-calendar";
import { useState } from "react";

const plans: [string, number, number, number, EventColor][] = [
  ["Monday hello", 0, 9, 9.5, "slate"],
  ["Plan the week", 0, 10, 11.5, "blue"],
  ["Lunch, all of us", 1, 12.5, 13.5, "green"],
  ["Look at the new logo", 1, 15, 16, "violet"],
  ["Quiet morning", 2, 9, 12, "slate"],
  ["Ana and Tom", 2, 14, 14.5, "blue"],
  ["Visit the printer", 3, 10.5, 12, "amber"],
  ["Try it with a customer", 3, 14, 15.5, "violet"],
  ["Show what we made", 4, 11, 12, "rose"],
  ["Cake", 4, 16, 17, "green"],
];

/** This week's plans, so the calendar always opens on something. */
function thisWeek(): CalendarEvent[] {
  const today = new Date();
  const monday = today.getDate() - ((today.getDay() + 6) % 7);
  const at = (day: number, hour: number) =>
    new Date(
      today.getFullYear(),
      today.getMonth(),
      monday + day,
      Math.floor(hour),
      (hour % 1) * 60,
    );
  return plans.map(([title, day, from, to, color]) => ({
    id: title,
    title,
    start: at(day, from),
    end: at(day, to),
    color,
  }));
}

/** Only drawn in the browser, as the week depends on the visitor's clock. */
export default function Week() {
  const [events, setEvents] = useState(thisWeek);
  const [narrow] = useState(() => window.innerWidth < 640);
  return (
    <EventCalendar
      events={events}
      onEventChange={(next) =>
        setEvents((all) => all.map((each) => (each.id === next.id ? next : each)))
      }
      defaultView={narrow ? "day" : "week"}
      weekStartsOn={1}
      scrollToHour={9}
      className="h-full"
    />
  );
}
