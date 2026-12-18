"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A calendar of events in month, week and day views, where events can be dragged to a new
 * time or day and stretched from their bottom edge.
 *
 *   const [events, setEvents] = useState<CalendarEvent[]>(initial);
 *
 *   <EventCalendar
 *     events={events}
 *     onEventChange={(next) => setEvents((all) => all.map((e) => (e.id === next.id ? next : e)))}
 *     onEventClick={open}
 *     onSlotClick={(start) => create(start)}
 *     className="h-[40rem]"
 *   />
 *
 * Events snap to 15 minutes as you drag, springing from slot to slot; overlapping events sit
 * side by side. Periods slide in from the side you're heading to, the view switcher's pill
 * glides between Month, Week and Day, and a line marks the current time. Without
 * `onEventChange` the calendar is read-only.
 *
 * From the keyboard, a focused event moves with Alt and the arrow keys (15 minutes, or a day;
 * in the month view a day, or a week) and grows or shrinks with Alt+Shift+Up/Down. Each move
 * is announced. No date library is needed: dates are plain `Date`s in local time, formatted
 * with `Intl` in the given `locale`.
 */

type EventColor = "blue" | "green" | "amber" | "rose" | "violet" | "slate";

type CalendarEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  /** Shown in the all-day row instead of at a time. Events that cross midnight are, too. */
  allDay?: boolean;
  color?: EventColor;
  location?: string;
};

type EventCalendarView = "month" | "week" | "day";

const colors: Record<EventColor, string> = {
  blue: "bg-blue-500/15 text-blue-800 dark:text-blue-200 before:bg-blue-500",
  green: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 before:bg-emerald-500",
  amber: "bg-amber-500/20 text-amber-900 dark:text-amber-200 before:bg-amber-500",
  rose: "bg-rose-500/15 text-rose-800 dark:text-rose-200 before:bg-rose-500",
  violet: "bg-violet-500/15 text-violet-800 dark:text-violet-200 before:bg-violet-500",
  slate: "bg-slate-500/15 text-slate-800 dark:text-slate-200 before:bg-slate-500",
};

const dots: Record<EventColor, string> = {
  blue: "bg-blue-500",
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  violet: "bg-violet-500",
  slate: "bg-slate-500",
};

/* -------------------------------------------------------------------------------------------- */
/* Dates                                                                                        */
/* -------------------------------------------------------------------------------------------- */

const MINUTE = 60_000;
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date: Date, days: number) =>
  new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + days,
    date.getHours(),
    date.getMinutes(),
  );
const addMinutes = (date: Date, minutes: number) => new Date(date.getTime() + minutes * MINUTE);
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();
const minutesOf = (date: Date) => date.getHours() * 60 + date.getMinutes();
const atMinutes = (day: Date, minutes: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const daysBetween = (a: Date, b: Date) =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / (24 * 60 * MINUTE));

function startOfWeek(date: Date, weekStartsOn: number) {
  const day = startOfDay(date);
  return addDays(day, -((day.getDay() - weekStartsOn + 7) % 7));
}

function firstDayOfWeek(locale: string): number {
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
    return firstDay ? firstDay % 7 : 0;
  } catch {
    return 0;
  }
}

/** Shown in the all-day row: marked all-day, or running past the day it starts on. */
const isAllDay = (event: CalendarEvent) =>
  Boolean(event.allDay) || !sameDay(event.start, addMinutes(event.end, -1));

/** Whether the event falls on the day at all. */
function onDay(event: CalendarEvent, day: Date) {
  const dayStart = startOfDay(day).getTime();
  const dayEnd = addDays(startOfDay(day), 1).getTime();
  return (
    event.start.getTime() < dayEnd &&
    Math.max(event.end.getTime(), event.start.getTime() + 1) > dayStart
  );
}

/** The days a view shows: a whole number of weeks for the month, 7 for a week, 1 for a day. */
function visibleDays(view: EventCalendarView, date: Date, weekStartsOn: number) {
  if (view === "day") return [startOfDay(date)];
  if (view === "week") {
    const first = startOfWeek(date, weekStartsOn);
    return Array.from({ length: 7 }, (_, i) => addDays(first, i));
  }
  const first = startOfWeek(new Date(date.getFullYear(), date.getMonth(), 1), weekStartsOn);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const weeks = Math.ceil((daysBetween(first, last) + 1) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i));
}

function step(view: EventCalendarView, date: Date, by: number) {
  if (view === "day") return addDays(startOfDay(date), by);
  if (view === "week") return addDays(startOfDay(date), by * 7);
  return new Date(date.getFullYear(), date.getMonth() + by, 1);
}

function periodKey(view: EventCalendarView, date: Date, weekStartsOn: number) {
  if (view === "month") return `m-${date.getFullYear()}-${date.getMonth()}`;
  if (view === "week") return `w-${dayKey(startOfWeek(date, weekStartsOn))}`;
  return `d-${dayKey(date)}`;
}

/**
 * Columns for overlapping events: each runs of overlapping events shares out the width, and
 * each event takes the first column that's free when it starts.
 */
function layoutColumns(events: CalendarEvent[]) {
  const sorted = [...events].sort(
    (a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime(),
  );
  const placed = new Map<string, { column: number; columns: number }>();
  let cluster: { id: string; column: number }[] = [];
  let columnEnds: number[] = [];
  let clusterEnd = 0;
  const flush = () => {
    for (const item of cluster)
      placed.set(item.id, { column: item.column, columns: columnEnds.length });
    cluster = [];
    columnEnds = [];
  };
  for (const event of sorted) {
    const start = event.start.getTime();
    // Give every event at least 20 minutes, so short ones don't overlap their neighbours' text.
    const end = Math.max(event.end.getTime(), start + 20 * MINUTE);
    if (cluster.length && start >= clusterEnd) flush();
    let column = columnEnds.findIndex((columnEnd) => columnEnd <= start);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(end);
    } else {
      columnEnds[column] = end;
    }
    cluster.push({ id: event.id, column });
    clusterEnd = Math.max(cluster.length === 1 ? 0 : clusterEnd, end);
  }
  flush();
  return placed;
}

/* -------------------------------------------------------------------------------------------- */
/* Calendar                                                                                     */
/* -------------------------------------------------------------------------------------------- */

type EventCalendarProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  events: CalendarEvent[];
  /** Called with the moved or resized event. Without it, events can't be moved. */
  onEventChange?: (event: CalendarEvent) => void;
  onEventClick?: (event: CalendarEvent) => void;
  /** A click on an empty time (or day, in the month view), e.g. to create an event there. */
  onSlotClick?: (start: Date) => void;
  view?: EventCalendarView;
  defaultView?: EventCalendarView;
  onViewChange?: (view: EventCalendarView) => void;
  /** Any day in the period shown. */
  date?: Date;
  defaultDate?: Date;
  onDateChange?: (date: Date) => void;
  /** Which views the switcher offers. Default all three. */
  views?: EventCalendarView[];
  /** For month, weekday and time names. Default "en-US". */
  locale?: string;
  /** 0 is Sunday. Defaults to the locale's first day of the week. */
  weekStartsOn?: number;
  /** The hour the time grid scrolls to at first. Default 8. */
  scrollToHour?: number;
  /** Height of an hour in the time grid, in px. Default 48. */
  hourHeight?: number;
  /** The minutes events snap to while moving. Default 15. */
  snapMinutes?: number;
  /** Today, for the highlight and the current-time line. Defaults to now. */
  now?: Date;
};

function EventCalendar({
  events,
  onEventChange,
  onEventClick,
  onSlotClick,
  view: viewProp,
  defaultView = "week",
  onViewChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  views = ["month", "week", "day"],
  locale = "en-US",
  weekStartsOn: weekStartsOnProp,
  scrollToHour = 8,
  hourHeight = 48,
  snapMinutes = 15,
  now: nowProp,
  className,
  ...props
}: EventCalendarProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const id = React.useId();
  const [uncontrolledView, setUncontrolledView] = React.useState(defaultView);
  const view = viewProp ?? uncontrolledView;
  const [uncontrolledDate, setUncontrolledDate] = React.useState(() =>
    startOfDay(defaultDate ?? nowProp ?? new Date()),
  );
  const date = dateProp ?? uncontrolledDate;
  const [direction, setDirection] = React.useState(0);
  const weekStartsOn = weekStartsOnProp ?? firstDayOfWeek(locale);
  const now = useNow(nowProp);
  const [announcement, setAnnouncement] = React.useState("");
  // What's "today", and how Intl writes dates, can differ between the server and the browser
  // (time zones, ICU versions), so dates render once the calendar is in the browser.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const setView = (next: EventCalendarView) => {
    if (next === view) return;
    setDirection(0);
    if (viewProp === undefined) setUncontrolledView(next);
    onViewChange?.(next);
  };
  const setDate = (next: Date, towards = 0) => {
    setDirection(towards);
    if (dateProp === undefined) setUncontrolledDate(next);
    onDateChange?.(next);
  };
  const openDay = (day: Date) => {
    setDate(day, 0);
    if (views.includes("day")) setView("day");
  };

  const days = visibleDays(view, date, weekStartsOn);
  const timeFormat = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }),
    [locale],
  );
  const announceFormat = React.useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: "long",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    [locale],
  );

  const commit = (event: CalendarEvent, start: Date, end: Date) => {
    if (start.getTime() === event.start.getTime() && end.getTime() === event.end.getTime()) return;
    onEventChange?.({ ...event, start, end });
    const allDay = isAllDay(event);
    setAnnouncement(
      allDay
        ? `${event.title} moved to ${new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric" }).format(start)}`
        : `${event.title}: ${announceFormat.format(start)} to ${timeFormat.format(end)}`,
    );
  };

  const context: ViewContextValue = {
    id,
    days,
    events,
    editable: Boolean(onEventChange),
    reduced,
    now,
    locale,
    timeFormat,
    hourHeight,
    snapMinutes,
    scrollToHour,
    commit,
    onEventClick,
    onSlotClick,
    openDay,
    month: date.getMonth(),
  };

  const key = periodKey(view, date, weekStartsOn);
  const title = formatTitle(view, date, days, locale);

  return (
    <div
      data-slot="event-calendar"
      data-view={view}
      className={cn(
        "flex h-[40rem] min-h-0 flex-col overflow-hidden rounded-xl border bg-surface text-surface-foreground",
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-1">
          <HeaderButton
            onClick={() =>
              setDate(startOfDay(now), Math.sign(startOfDay(now).getTime() - date.getTime()))
            }
            className="mr-1 border px-3"
          >
            Today
          </HeaderButton>
          <HeaderButton
            aria-label={`Previous ${view}`}
            onClick={() => setDate(step(view, date, -1), -1)}
          >
            <Chevron d="m15 18-6-6 6-6" />
          </HeaderButton>
          <HeaderButton aria-label={`Next ${view}`} onClick={() => setDate(step(view, date, 1), 1)}>
            <Chevron d="m9 18 6-6-6-6" />
          </HeaderButton>
        </div>
        <h2
          data-slot="event-calendar-title"
          aria-live="polite"
          className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight"
        >
          {mounted ? title : "\u00a0"}
        </h2>
        {views.length > 1 && (
          <LayoutGroup id={`${id}-views`}>
            {/* biome-ignore lint/a11y/useSemanticElements: a fieldset doesn't suit a segmented control */}
            <div
              role="group"
              aria-label="View"
              className="flex items-center rounded-lg bg-muted p-0.5"
            >
              {views.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === view}
                  onClick={() => setView(option)}
                  className={cn(
                    "relative h-7 rounded-md px-2.5 text-xs font-medium capitalize outline-none transition-colors duration-(--duration-fast)",
                    "focus-visible:ring-2 focus-visible:ring-ring",
                    option === view
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option === view && (
                    <motion.span
                      layoutId="pill"
                      transition={reduced ? { duration: 0 } : spring.snappy}
                      className="absolute inset-0 rounded-md bg-surface shadow-sm"
                    />
                  )}
                  <span className="relative">{option}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
        )}
      </div>
      <div className="relative min-h-0 flex-1">
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          {mounted && (
            <motion.div
              key={`${view}-${key}`}
              custom={direction}
              variants={{
                enter: (d: number) =>
                  reduced ? { opacity: 0 } : { opacity: 0, x: d * 32, scale: d ? 1 : 0.99 },
                center: { opacity: 1, x: 0, scale: 1 },
                exit: (d: number) => (reduced ? { opacity: 0 } : { opacity: 0, x: d * -32 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: duration.base, ease: ease.smooth }}
              className="absolute inset-0 flex flex-col"
            >
              <ViewContext.Provider value={context}>
                {view === "month" ? <MonthView /> : <TimeGrid />}
              </ViewContext.Provider>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}

function formatTitle(view: EventCalendarView, date: Date, days: Date[], locale: string) {
  if (view === "month") {
    return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date);
  }
  if (view === "day") {
    return new Intl.DateTimeFormat(locale, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(date);
  }
  const format = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const first = days[0] as Date;
  const last = days[days.length - 1] as Date;
  return typeof format.formatRange === "function"
    ? format.formatRange(first, last)
    : `${format.format(first)} – ${format.format(last)}`;
}

/** The current time, ticking every minute, unless `now` is given. */
function useNow(fixed?: Date) {
  const [now, setNow] = React.useState(() => fixed ?? new Date());
  React.useEffect(() => {
    if (fixed) {
      setNow(fixed);
      return;
    }
    const id = setInterval(() => setNow(new Date()), MINUTE);
    return () => clearInterval(id);
  }, [fixed]);
  return now;
}

function HeaderButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-8 min-w-8 items-center justify-center rounded-md text-sm font-medium outline-none",
        "transition-[background-color,scale] duration-(--duration-fast) ease-(--ease-smooth) hover:bg-accent active:scale-95 focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    />
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d={d} />
    </svg>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Shared view state and dragging                                                               */
/* -------------------------------------------------------------------------------------------- */

type ViewContextValue = {
  id: string;
  days: Date[];
  events: CalendarEvent[];
  editable: boolean;
  reduced: boolean;
  now: Date;
  locale: string;
  timeFormat: Intl.DateTimeFormat;
  hourHeight: number;
  snapMinutes: number;
  scrollToHour: number;
  month: number;
  commit: (event: CalendarEvent, start: Date, end: Date) => void;
  onEventClick?: (event: CalendarEvent) => void;
  onSlotClick?: (start: Date) => void;
  openDay: (day: Date) => void;
};

const ViewContext = React.createContext<ViewContextValue | null>(null);

function useView() {
  const context = React.useContext(ViewContext);
  if (!context) throw new Error("Event calendar views must be inside an EventCalendar.");
  return context;
}

type Preview = { id: string; start: Date; end: Date };

/**
 * Pointer dragging for events. Nothing moves until the pointer has travelled a few pixels, so
 * a click still opens the event. `place` turns the pointer's position into the new times.
 */
function useEventDrag(commit: ViewContextValue["commit"]) {
  const [preview, setPreview] = React.useState<Preview | null>(null);
  const dragged = React.useRef(false);

  const begin = (
    pointer: React.PointerEvent<HTMLElement>,
    event: CalendarEvent,
    place: (move: PointerEvent, from: { x: number; y: number }) => { start: Date; end: Date },
  ) => {
    if (pointer.button !== 0) return;
    const element = pointer.currentTarget;
    const from = { x: pointer.clientX, y: pointer.clientY };
    let moving = false;
    let latest: { start: Date; end: Date } | null = null;
    element.setPointerCapture?.(pointer.pointerId);

    const onMove = (move: PointerEvent) => {
      if (!moving && Math.hypot(move.clientX - from.x, move.clientY - from.y) < 4) return;
      moving = true;
      dragged.current = true;
      latest = place(move, from);
      setPreview({ id: event.id, ...latest });
    };
    const onEnd = (end: PointerEvent) => {
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerup", onEnd);
      element.removeEventListener("pointercancel", onEnd);
      setPreview(null);
      if (moving && latest && end.type === "pointerup") commit(event, latest.start, latest.end);
      // The click that follows a drag shouldn't open the event.
      setTimeout(() => {
        dragged.current = false;
      }, 0);
    };
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerup", onEnd);
    element.addEventListener("pointercancel", onEnd);
  };

  return { preview, begin, dragged };
}

/* -------------------------------------------------------------------------------------------- */
/* Week and day                                                                                 */
/* -------------------------------------------------------------------------------------------- */

function TimeGrid() {
  const {
    id,
    days,
    events,
    editable,
    reduced,
    now,
    locale,
    timeFormat,
    hourHeight,
    snapMinutes,
    scrollToHour,
    commit,
    onEventClick,
    onSlotClick,
    openDay,
  } = useView();
  const scroller = React.useRef<HTMLDivElement>(null);
  const columns = React.useRef<HTMLDivElement>(null);
  const { preview, begin, dragged } = useEventDrag(commit);
  const pxPerMinute = hourHeight / 60;
  const snap = (minutes: number) => Math.round(minutes / snapMinutes) * snapMinutes;

  React.useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scrollToHour * hourHeight - 8;
  }, [scrollToHour, hourHeight]);

  const shown = events.map((event) =>
    preview?.id === event.id ? { ...event, start: preview.start, end: preview.end } : event,
  );
  const timed = shown.filter((event) => !isAllDay(event));
  const allDay = shown.filter(isAllDay);
  const first = days[0] as Date;
  const placement = React.useMemo(() => {
    const result = new Map<string, { column: number; columns: number }>();
    for (const day of days) {
      const onThisDay = timed.filter((event) => sameDay(event.start, day));
      for (const [key, value] of layoutColumns(onThisDay)) result.set(key, value);
    }
    return result;
  }, [days, timed]);

  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const hourLabel = new Intl.DateTimeFormat(locale, { hour: "numeric" });
  const template = { gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))` };

  /** Day and snapped minutes under a pointer, from the columns' box. */
  const pointAt = (clientX: number, clientY: number) => {
    const box = columns.current?.getBoundingClientRect();
    if (!box) return { dayIndex: 0, minutes: 0 };
    const dayIndex = Math.min(
      days.length - 1,
      Math.max(0, Math.floor(((clientX - box.left) / box.width) * days.length)),
    );
    return { dayIndex, minutes: (clientY - box.top) / pxPerMinute };
  };

  const startMove = (pointer: React.PointerEvent<HTMLElement>, event: CalendarEvent) => {
    const length = event.end.getTime() - event.start.getTime();
    const grab = pointAt(pointer.clientX, pointer.clientY);
    const offset = grab.minutes - minutesOf(event.start);
    begin(pointer, event, (move) => {
      const at = pointAt(move.clientX, move.clientY);
      const day = days[at.dayIndex] as Date;
      const minutes = Math.min(24 * 60 - length / MINUTE, Math.max(0, snap(at.minutes - offset)));
      const start = atMinutes(day, minutes);
      return { start, end: new Date(start.getTime() + length) };
    });
  };

  const startResize = (pointer: React.PointerEvent<HTMLElement>, event: CalendarEvent) => {
    pointer.stopPropagation();
    const day = startOfDay(event.start);
    begin(pointer, event, (move) => {
      const at = pointAt(move.clientX, move.clientY);
      const minutes = Math.min(
        24 * 60,
        Math.max(minutesOf(event.start) + snapMinutes, snap(at.minutes)),
      );
      return { start: event.start, end: atMinutes(day, minutes) };
    });
  };

  const onKey = (keyEvent: React.KeyboardEvent, event: CalendarEvent) => {
    if (!editable || !keyEvent.altKey) return;
    const keys: Record<string, [number, number]> = keyEvent.shiftKey
      ? { ArrowUp: [0, -snapMinutes], ArrowDown: [0, snapMinutes] }
      : {
          ArrowUp: [-snapMinutes, -snapMinutes],
          ArrowDown: [snapMinutes, snapMinutes],
          ArrowLeft: [-24 * 60, -24 * 60],
          ArrowRight: [24 * 60, 24 * 60],
        };
    const change = keys[keyEvent.key];
    if (!change) return;
    keyEvent.preventDefault();
    const start = addMinutes(event.start, change[0]);
    const end = addMinutes(event.end, change[1]);
    if (end.getTime() - start.getTime() < snapMinutes * MINUTE) return;
    if (!sameDay(start, addMinutes(end, -1))) return;
    commit(event, start, end);
  };

  const nowIndex = days.findIndex((day) => sameDay(day, now));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Day names */}
      <div className="grid border-b [scrollbar-gutter:stable] overflow-hidden" style={template}>
        <div />
        {days.map((day) => {
          const today = sameDay(day, now);
          return (
            <button
              key={dayKey(day)}
              type="button"
              onClick={() => openDay(day)}
              disabled={days.length === 1}
              aria-label={new Intl.DateTimeFormat(locale, {
                weekday: "long",
                month: "long",
                day: "numeric",
              }).format(day)}
              className="flex flex-col items-center gap-0.5 py-2 outline-none enabled:hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <span className={cn("text-xs", today ? "text-primary" : "text-muted-foreground")}>
                {weekday.format(day)}
              </span>
              <span
                className={cn(
                  "inline-flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                  today && "bg-primary text-primary-foreground",
                )}
              >
                {day.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      {/* All-day events */}
      {allDay.length > 0 && (
        <div className="grid border-b [scrollbar-gutter:stable] overflow-hidden" style={template}>
          <div className="self-center pr-2 text-right text-[0.6875rem] text-muted-foreground">
            all-day
          </div>
          {days.map((day) => (
            <div key={dayKey(day)} className="grid min-w-0 content-start gap-0.5 border-l p-0.5">
              {allDay
                .filter((event) => onDay(event, day))
                .map((event) => (
                  <EventChip key={event.id} event={event} onClick={() => onEventClick?.(event)} />
                ))}
            </div>
          ))}
        </div>
      )}

      {/* Hours */}
      <div
        ref={scroller}
        data-slot="event-calendar-scroller"
        className="relative min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]"
      >
        <div className="grid" style={{ ...template, height: 24 * hourHeight }}>
          <div className="relative">
            {Array.from({ length: 23 }, (_, i) => i + 1).map((hour) => (
              <span
                key={hour}
                className="absolute right-2 -translate-y-1/2 text-[0.6875rem] text-muted-foreground tabular-nums"
                style={{ top: hour * hourHeight }}
              >
                {hourLabel.format(new Date(2000, 0, 1, hour))}
              </span>
            ))}
          </div>
          <div
            ref={columns}
            className="relative col-span-full col-start-2 grid"
            style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
          >
            {/* Hour lines and empty slots */}
            {days.map((day) => (
              // biome-ignore lint/a11y/noStaticElementInteractions: clicking an empty slot is a pointer shortcut; give onSlotClick a keyboard route too, such as a New event button
              // biome-ignore lint/a11y/useKeyWithClickEvents: as above
              <div
                key={dayKey(day)}
                data-slot="event-calendar-day"
                data-day={dayKey(day)}
                onClick={(click) => {
                  if (!onSlotClick || click.target !== click.currentTarget) return;
                  const box = click.currentTarget.getBoundingClientRect();
                  const minutes = Math.floor((click.clientY - box.top) / pxPerMinute / 30) * 30;
                  onSlotClick(atMinutes(day, minutes));
                }}
                className={cn(
                  "relative border-l bg-[linear-gradient(to_bottom,var(--border)_1px,transparent_1px)]",
                  sameDay(day, now) && "bg-primary/[0.03]",
                  onSlotClick && "cursor-cell",
                )}
                style={{ backgroundSize: `100% ${hourHeight}px` }}
              />
            ))}

            {/* Events, in one layer across the days, so a moved event glides between them */}
            <div className="pointer-events-none absolute inset-0">
              {timed.map((event) => {
                const dayIndex = daysBetween(first, event.start);
                if (dayIndex < 0 || dayIndex >= days.length) return null;
                const place = placement.get(event.id) ?? { column: 0, columns: 1 };
                const top = minutesOf(event.start) * pxPerMinute;
                const height = Math.max(
                  20,
                  ((event.end.getTime() - event.start.getTime()) / MINUTE) * pxPerMinute - 2,
                );
                const width = 100 / days.length / place.columns;
                const moving = preview?.id === event.id;
                return (
                  <motion.div
                    key={event.id}
                    layout={reduced ? false : "position"}
                    transition={spring.snappy}
                    data-slot="event-calendar-event"
                    data-moving={moving || undefined}
                    className={cn("pointer-events-auto absolute px-0.5", moving && "z-20")}
                    style={{
                      top,
                      height,
                      left: `${(dayIndex / days.length) * 100 + place.column * width}%`,
                      width: `${width}%`,
                    }}
                  >
                    <EventBlock
                      event={event}
                      timeFormat={timeFormat}
                      height={height}
                      editable={editable}
                      moving={moving}
                      onPointerDown={editable ? (pointer) => startMove(pointer, event) : undefined}
                      onResizeStart={
                        editable ? (pointer) => startResize(pointer, event) : undefined
                      }
                      onClick={() => {
                        if (!dragged.current) onEventClick?.(event);
                      }}
                      onKeyDown={(keyEvent) =>
                        onKey(keyEvent, events.find((e) => e.id === event.id) ?? event)
                      }
                    />
                  </motion.div>
                );
              })}
            </div>

            {/* The current time */}
            {nowIndex >= 0 && (
              <div
                aria-hidden="true"
                data-slot="event-calendar-now"
                className="pointer-events-none absolute z-10 h-0.5 bg-rose-500"
                style={{
                  top: minutesOf(now) * pxPerMinute - 1,
                  left: `${(nowIndex / days.length) * 100}%`,
                  width: `${100 / days.length}%`,
                }}
              >
                <span className="absolute -top-[5px] -left-[5px] size-3 rounded-full bg-rose-500" />
              </div>
            )}
          </div>
        </div>
      </div>
      <span className="sr-only" id={`${id}-hint`}>
        {editable
          ? "Alt and the arrow keys move the event; Alt, Shift and up or down change its length."
          : ""}
      </span>
    </div>
  );
}

type EventBlockProps = {
  event: CalendarEvent;
  timeFormat: Intl.DateTimeFormat;
  height: number;
  editable: boolean;
  moving: boolean;
  onPointerDown?: (pointer: React.PointerEvent<HTMLElement>) => void;
  onResizeStart?: (pointer: React.PointerEvent<HTMLElement>) => void;
  onClick: () => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
};

function EventBlock({
  event,
  timeFormat,
  height,
  editable,
  moving,
  onPointerDown,
  onResizeStart,
  onClick,
  onKeyDown,
}: EventBlockProps) {
  const { id } = useView();
  const color = event.color ?? "blue";
  const time = `${timeFormat.format(event.start)} – ${timeFormat.format(event.end)}`;
  const compact = height < 40;
  return (
    <div className="group/event relative h-full">
      <button
        type="button"
        onPointerDown={onPointerDown}
        onClick={onClick}
        onKeyDown={onKeyDown}
        aria-label={`${event.title}, ${time}${event.location ? `, ${event.location}` : ""}`}
        aria-describedby={editable ? `${id}-hint` : undefined}
        aria-keyshortcuts={
          editable ? "Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight" : undefined
        }
        className={cn(
          "relative flex size-full touch-none flex-col overflow-hidden rounded-md py-1 pr-1.5 pl-2.5 text-left text-xs outline-none select-none",
          "before:absolute before:inset-y-1 before:left-1 before:w-[3px] before:rounded-full",
          "transition-[box-shadow,scale] duration-(--duration-fast) ease-(--ease-smooth) focus-visible:ring-2 focus-visible:ring-ring",
          colors[color],
          editable && "cursor-grab active:cursor-grabbing",
          moving && "scale-[1.02] shadow-lg ring-1 ring-foreground/10",
          compact && "flex-row items-center gap-1.5 py-0",
        )}
      >
        <span className="truncate font-medium">{event.title}</span>
        <span className={cn("truncate tabular-nums opacity-80", compact && "shrink-0")}>
          {compact ? timeFormat.format(event.start) : time}
        </span>
        {!compact && height >= 64 && event.location && (
          <span className="truncate opacity-70">{event.location}</span>
        )}
      </button>
      {onResizeStart && (
        <span
          aria-hidden="true"
          data-slot="event-calendar-resize"
          onPointerDown={onResizeStart}
          className="absolute inset-x-1 -bottom-0.5 h-2 cursor-ns-resize touch-none rounded-full after:absolute after:inset-x-1/3 after:top-1/2 after:h-0.5 after:-translate-y-1/2 after:rounded-full after:bg-current after:opacity-0 after:transition-opacity group-hover/event:after:opacity-40"
        />
      )}
    </div>
  );
}

function EventChip({
  event,
  onClick,
  time,
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "onClick"> & {
  event: CalendarEvent;
  onClick: () => void;
  time?: string;
}) {
  const color = event.color ?? "blue";
  return (
    <button
      type="button"
      data-slot="event-calendar-chip"
      onClick={onClick}
      aria-label={`${event.title}${time ? `, ${time}` : ", all day"}`}
      className={cn(
        "flex h-5 w-full min-w-0 touch-none items-center gap-1.5 rounded px-1.5 text-left text-[0.6875rem] outline-none select-none",
        "transition-colors duration-(--duration-fast) hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        !time && cn(colors[color], "before:hidden font-medium hover:brightness-95"),
        className,
      )}
      {...props}
    >
      {time && (
        <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", dots[color])} />
      )}
      {time && <span className="shrink-0 text-muted-foreground tabular-nums">{time}</span>}
      <span className="truncate">{event.title}</span>
    </button>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Month                                                                                        */
/* -------------------------------------------------------------------------------------------- */

const MONTH_ROWS_SHOWN = 3;

function MonthView() {
  const {
    id,
    days,
    events,
    editable,
    reduced,
    now,
    locale,
    month,
    commit,
    onEventClick,
    onSlotClick,
    openDay,
  } = useView();
  const grid = React.useRef<HTMLDivElement>(null);
  const { preview, begin, dragged } = useEventDrag(commit);
  const weeks = days.length / 7;
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const fullDay = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const shortTime = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });

  const shown = events.map((event) =>
    preview?.id === event.id ? { ...event, start: preview.start, end: preview.end } : event,
  );
  const sortForDay = (list: CalendarEvent[]) =>
    [...list].sort(
      (a, b) => Number(isAllDay(b)) - Number(isAllDay(a)) || a.start.getTime() - b.start.getTime(),
    );

  const dayAt = (clientX: number, clientY: number) => {
    const box = grid.current?.getBoundingClientRect();
    if (!box) return 0;
    const column = Math.min(6, Math.max(0, Math.floor(((clientX - box.left) / box.width) * 7)));
    const row = Math.min(
      weeks - 1,
      Math.max(0, Math.floor(((clientY - box.top) / box.height) * weeks)),
    );
    return row * 7 + column;
  };

  const startMove = (pointer: React.PointerEvent<HTMLElement>, event: CalendarEvent) => {
    const from = dayAt(pointer.clientX, pointer.clientY);
    begin(pointer, event, (move) => {
      const by = dayAt(move.clientX, move.clientY) - from;
      return { start: addDays(event.start, by), end: addDays(event.end, by) };
    });
  };

  const onKey = (keyEvent: React.KeyboardEvent, event: CalendarEvent) => {
    if (!editable || !keyEvent.altKey) return;
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[keyEvent.key];
    if (by === undefined) return;
    keyEvent.preventDefault();
    commit(event, addDays(event.start, by), addDays(event.end, by));
  };

  const first = days[0] as Date;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid grid-cols-7 border-b">
        {days.slice(0, 7).map((day) => (
          <div key={dayKey(day)} className="py-2 text-center text-xs text-muted-foreground">
            {weekday.format(day)}
          </div>
        ))}
      </div>
      <div
        ref={grid}
        className="grid min-h-0 flex-1 grid-cols-7"
        style={{ gridTemplateRows: `repeat(${weeks}, minmax(0, 1fr))` }}
      >
        <LayoutGroup id={`${id}-month-${dayKey(first)}`}>
          {days.map((day, index) => {
            const today = sameDay(day, now);
            const outside = day.getMonth() !== month;
            const dayEvents = sortForDay(shown.filter((event) => onDay(event, day)));
            const visible = dayEvents.slice(
              0,
              dayEvents.length > MONTH_ROWS_SHOWN ? MONTH_ROWS_SHOWN - 1 : MONTH_ROWS_SHOWN,
            );
            const hidden = dayEvents.length - visible.length;
            return (
              // biome-ignore lint/a11y/noStaticElementInteractions: clicking an empty slot is a pointer shortcut; give onSlotClick a keyboard route too, such as a New event button
              // biome-ignore lint/a11y/useKeyWithClickEvents: as above
              <div
                key={dayKey(day)}
                data-slot="event-calendar-day"
                data-day={dayKey(day)}
                data-outside={outside || undefined}
                onClick={(click) => {
                  if (!onSlotClick || click.target !== click.currentTarget) return;
                  onSlotClick(atMinutes(day, 9 * 60));
                }}
                className={cn(
                  "flex min-h-0 min-w-0 flex-col gap-0.5 overflow-hidden border-b border-l p-1 first:border-l-0 [&:nth-child(7n+1)]:border-l-0",
                  index >= days.length - 7 && "border-b-0",
                  outside && "bg-muted/40",
                  onSlotClick && "cursor-cell",
                )}
              >
                <button
                  type="button"
                  onClick={() => openDay(day)}
                  aria-label={`${fullDay.format(day)}${dayEvents.length ? `, ${dayEvents.length} event${dayEvents.length === 1 ? "" : "s"}` : ""}`}
                  className={cn(
                    "inline-flex size-6 shrink-0 items-center justify-center self-start rounded-full text-xs tabular-nums outline-none",
                    "transition-colors duration-(--duration-fast) hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                    outside && "text-muted-foreground",
                    today && "bg-primary font-semibold text-primary-foreground hover:bg-primary/90",
                  )}
                >
                  {day.getDate()}
                </button>
                {visible.map((event) => (
                  <motion.div
                    key={event.id}
                    // Only the copy on the start day travels when moved; a multi-day event has one per day.
                    layoutId={reduced || !sameDay(event.start, day) ? undefined : event.id}
                    transition={spring.snappy}
                    className={cn(preview?.id === event.id && "relative z-10")}
                  >
                    <EventChip
                      event={event}
                      time={isAllDay(event) ? undefined : shortTime.format(event.start)}
                      onPointerDown={
                        editable && sameDay(event.start, day)
                          ? (pointer) => startMove(pointer, event)
                          : undefined
                      }
                      onClick={() => {
                        if (!dragged.current) onEventClick?.(event);
                      }}
                      onKeyDown={(keyEvent) =>
                        onKey(keyEvent, events.find((e) => e.id === event.id) ?? event)
                      }
                      aria-keyshortcuts={
                        editable
                          ? "Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight"
                          : undefined
                      }
                      className={cn(
                        editable &&
                          sameDay(event.start, day) &&
                          "cursor-grab active:cursor-grabbing",
                        preview?.id === event.id &&
                          "bg-surface shadow-md ring-1 ring-foreground/10",
                      )}
                    />
                  </motion.div>
                ))}
                {hidden > 0 && (
                  <button
                    type="button"
                    onClick={() => openDay(day)}
                    className="h-5 shrink-0 rounded px-1.5 text-left text-[0.6875rem] font-medium text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {hidden} more
                  </button>
                )}
              </div>
            );
          })}
        </LayoutGroup>
      </div>
    </div>
  );
}

export {
  type CalendarEvent,
  EventCalendar,
  type EventCalendarProps,
  type EventCalendarView,
  type EventColor,
  layoutColumns,
};
