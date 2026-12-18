"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A plan on a time line: tasks as bars, with their progress and what waits for what.
 *
 *   const [tasks, setTasks] = useState<GanttTask[]>(plan);
 *
 *   <Gantt
 *     label="Launch plan"
 *     tasks={tasks}
 *     onTaskChange={(next) => setTasks((all) => all.map((t) => (t.id === next.id ? next : t)))}
 *     onTaskClick={open}
 *   />
 *
 * Drag a bar to move it, or either end to change how long it takes; it snaps to whole days.
 * Arrows join each task to those it comes `after`, and turn red when it starts too early. Tasks
 * with the same `group` fold together under one summary. Without `onTaskChange` it's read-only.
 *
 * From the keyboard, a focused bar moves a day with Alt and the Left or Right arrow key, and
 * Alt+Shift changes its end instead. Each move is announced. Dates are plain `Date`s in local
 * time, and a task covers its end day, so one that starts and ends on the same day takes a day.
 */

type GanttColor = "primary" | "blue" | "green" | "amber" | "rose" | "violet" | "slate";
type GanttZoom = "day" | "week" | "month";

type GanttTask = {
  id: string;
  name: string;
  start: Date;
  /** The last day it covers. */
  end: Date;
  /** From 0 to 100. */
  progress?: number;
  color?: GanttColor;
  /** Tasks with the same one sit together under its name. */
  group?: string;
  /** Ids of the tasks that have to finish before this one starts. */
  after?: string[];
  /** Shows a diamond on its start day, for a date rather than a piece of work. */
  milestone?: boolean;
};

type GanttProps = Omit<React.ComponentProps<"div">, "children"> & {
  tasks: GanttTask[];
  /** The chart's accessible name, also shown above the tasks. */
  label: string;
  /** Called with the task as it now is, after a drag or a key press. */
  onTaskChange?: (task: GanttTask) => void;
  onTaskClick?: (task: GanttTask) => void;
  zoom?: GanttZoom;
  defaultZoom?: GanttZoom;
  onZoomChange?: (zoom: GanttZoom) => void;
  /** 0 for Sunday, 1 for Monday. Default 1. */
  weekStartsOn?: number;
  /** For dates, such as "pt-PT". */
  locale?: string;
  /** The height it scrolls at. A number is in pixels. Default 520. */
  maxHeight?: number | string;
};

const colors: Record<GanttColor, string> = {
  primary: "text-primary",
  blue: "text-blue-500",
  green: "text-emerald-500",
  amber: "text-amber-500",
  rose: "text-rose-500",
  violet: "text-violet-500",
  slate: "text-slate-500",
};

/** Pixels for a day. */
const scales: Record<GanttZoom, number> = { day: 36, week: 14, month: 1.6 };
const ROW = 40;
const HEADER = 52;

/* -------------------------------------------------------------------------------------------- */
/* Days, counted from 1970 in local time, so that clock changes can't get in the way            */
/* -------------------------------------------------------------------------------------------- */

const DAY = 86_400_000;
const dayOf = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
const dateOf = (day: number) => {
  const utc = new Date(day * DAY);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
};
const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};
/** 1 January 1970 was a Thursday. */
const weekday = (day: number) => (((day + 4) % 7) + 7) % 7;
const startOfWeek = (day: number, weekStartsOn: number) =>
  day - ((weekday(day) - weekStartsOn + 7) % 7);

type Span = { start: number; end: number };

/** Room for every task, with some to spare on both sides. */
function spanOf(tasks: GanttTask[], weekStartsOn: number): Span {
  const today = dayOf(new Date());
  const starts = tasks.map((task) => dayOf(task.start));
  const ends = tasks.map((task) => dayOf(task.milestone ? task.start : task.end));
  const first = starts.length > 0 ? Math.min(...starts) : today;
  const last = ends.length > 0 ? Math.max(...ends) : today + 28;
  return { start: startOfWeek(first - 4, weekStartsOn), end: last + 21 };
}

type Tick = { day: number; days: number; label: string };

/** The stretches between one boundary and the next, such as months. */
function ticks(
  from: number,
  to: number,
  next: (day: number) => number,
  label: (date: Date) => string,
) {
  const result: Tick[] = [];
  for (let day = from; day < to; ) {
    const end = Math.min(to, next(day));
    result.push({ day, days: end - day, label: label(dateOf(day)) });
    day = end;
  }
  return result;
}

const nextMonth = (day: number) => {
  const date = dateOf(day);
  return dayOf(new Date(date.getFullYear(), date.getMonth() + 1, 1));
};
const nextYear = (day: number) => dayOf(new Date(dateOf(day).getFullYear() + 1, 0, 1));

type DragMode = "move" | "start" | "end";

/** The task after a drag of so many days. It always keeps at least one. */
function moved(task: GanttTask, mode: DragMode, days: number): GanttTask {
  const length = dayOf(task.end) - dayOf(task.start);
  if (mode === "start") return { ...task, start: addDays(task.start, Math.min(days, length)) };
  if (mode === "end") return { ...task, end: addDays(task.end, Math.max(days, -length)) };
  return { ...task, start: addDays(task.start, days), end: addDays(task.end, days) };
}

type RowItem =
  | { type: "group"; name: string; tasks: GanttTask[]; open: boolean }
  | { type: "task"; task: GanttTask };

function toRows(tasks: GanttTask[], closed: ReadonlySet<string>): RowItem[] {
  const groups = new Map<string, GanttTask[]>([["", []]]);
  for (const task of tasks) {
    const name = task.group ?? "";
    groups.set(name, [...(groups.get(name) ?? []), task]);
  }
  return [...groups].flatMap(([name, inside]): RowItem[] => {
    const items = inside.map((task): RowItem => ({ type: "task", task }));
    if (!name) return items;
    const open = !closed.has(name);
    return [{ type: "group", name, tasks: inside, open }, ...(open ? items : [])];
  });
}

/** From the end of one bar to the start of another, around the corner when there's no room. */
function arrowPath(x1: number, y1: number, x2: number, y2: number) {
  const direct = x2 - x1 >= 20;
  const a = x1 + 10;
  const b = direct ? a : x2 - 10;
  const middle = direct ? (y1 + y2) / 2 : y1 + (Math.sign(y2 - y1) * ROW) / 2;
  return `M ${x1} ${y1} L ${a} ${y1} L ${a} ${middle} L ${b} ${middle} L ${b} ${y2} L ${x2 - 2} ${y2}`;
}

type Drag = { id: string; mode: DragMode; x: number; scroll: number; days: number };

function Gantt({
  tasks,
  label,
  onTaskChange,
  onTaskClick,
  zoom: zoomProp,
  defaultZoom = "day",
  onZoomChange,
  weekStartsOn = 1,
  locale = "en-GB",
  maxHeight = 520,
  className,
  ...props
}: GanttProps) {
  const id = React.useId();
  const reduced = useReducedMotionConfig();
  const scroller = React.useRef<HTMLDivElement>(null);
  const corner = React.useRef<HTMLDivElement>(null);
  const [uncontrolledZoom, setUncontrolledZoom] = React.useState(defaultZoom);
  const zoom = zoomProp ?? uncontrolledZoom;
  const px = scales[zoom];
  const [closed, setClosed] = React.useState<ReadonlySet<string>>(new Set());
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const [announcement, setAnnouncement] = React.useState("");
  const [room, setRoom] = React.useState(0);
  // Dates depend on the reader's time zone, so they're only drawn in the browser.
  const [today, setToday] = React.useState<number | null>(null);
  React.useEffect(() => setToday(dayOf(new Date())), []);
  const mounted = today !== null;

  // The days it covers. They only ever grow, so that moving a task doesn't move everything else.
  const [span, setSpan] = React.useState(() => spanOf(tasks, weekStartsOn));
  const needed = React.useMemo(() => spanOf(tasks, weekStartsOn), [tasks, weekStartsOn]);
  if (needed.start < span.start || needed.end > span.end)
    setSpan({
      start: Math.min(needed.start, span.start),
      end: Math.max(needed.end, span.end),
    });
  const days = Math.max(span.end - span.start, Math.ceil(room / px));
  const end = span.start + days;
  const width = days * px;
  const x = (day: number) => (day - span.start) * px;

  React.useLayoutEffect(() => {
    const element = scroller.current;
    if (!element || !mounted) return;
    const measure = () => setRoom(element.clientWidth - (corner.current?.offsetWidth ?? 0));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [mounted]);

  const scrollToDay = React.useCallback(
    (day: number, behavior?: ScrollBehavior) => {
      const element = scroller.current;
      if (!element) return;
      const visible = element.clientWidth - (corner.current?.offsetWidth ?? 0);
      const left = Math.max(0, (day - span.start + 0.5) * px - visible / 2);
      if (behavior) element.scrollTo?.({ left, behavior });
      else element.scrollLeft = left;
    },
    [span.start, px],
  );

  // Keeps the same day in the middle when the scale changes, or when days are added before it.
  const shown = React.useRef<{ start: number; px: number } | null>(null);
  React.useLayoutEffect(() => {
    const element = scroller.current;
    if (!element || today === null) return;
    const before = shown.current;
    shown.current = { start: span.start, px };
    if (!before) {
      // It opens on today when that's part of the plan.
      if (today >= span.start && today <= needed.end - 21) scrollToDay(today);
    } else if (before.start !== span.start || before.px !== px) {
      const visible = element.clientWidth - (corner.current?.offsetWidth ?? 0);
      scrollToDay(before.start - 0.5 + (element.scrollLeft + visible / 2) / before.px);
    }
  }, [today, span.start, px, needed.end, scrollToDay]);

  const shortDate = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }),
    [locale],
  );
  const datesOf = (task: GanttTask) =>
    task.milestone || dayOf(task.start) === dayOf(task.end)
      ? shortDate.format(task.start)
      : `${shortDate.format(task.start)} – ${shortDate.format(task.end)}`;

  const [top, bottom] = React.useMemo(() => {
    const format = (options: Intl.DateTimeFormatOptions) => {
      const formatter = new Intl.DateTimeFormat(locale, options);
      return (date: Date) => formatter.format(date);
    };
    const row = (next: (day: number) => number, text: (date: Date) => string) =>
      ticks(span.start, end, next, text);
    if (zoom === "month")
      return [
        row(nextYear, format({ year: "numeric" })),
        row(nextMonth, format({ month: "short" })),
      ];
    const months = row(nextMonth, format({ month: "long", year: "numeric" }));
    const numbers = format({ day: "numeric" });
    return zoom === "day"
      ? [months, row((day) => day + 1, numbers)]
      : [months, row((day) => startOfWeek(day, weekStartsOn) + 7, numbers)];
  }, [span.start, end, zoom, locale, weekStartsOn]);

  // What's being dragged shows where it would land.
  const preview = drag
    ? tasks.map((task) => (task.id === drag.id ? moved(task, drag.mode, drag.days) : task))
    : tasks;
  const rows = toRows(preview, closed);
  const byId = new Map(preview.map((task) => [task.id, task]));
  const rowOf = new Map(
    rows.flatMap((row, index) => (row.type === "task" ? [[row.task.id, index] as const] : [])),
  );
  const boxOf = (task: GanttTask) => {
    const from = x(dayOf(task.start));
    if (task.milestone) return { left: from + px / 2 - 9, right: from + px / 2 + 9 };
    return { left: from, right: Math.max(from + 6, x(dayOf(task.end) + 1)) };
  };
  const tooEarly = (task: GanttTask, before: GanttTask) =>
    before.milestone
      ? dayOf(task.start) < dayOf(before.start)
      : dayOf(task.start) <= dayOf(before.end);

  const arrows = preview.flatMap((task) =>
    (task.after ?? []).flatMap((other) => {
      const before = byId.get(other);
      const from = rowOf.get(other);
      const to = rowOf.get(task.id);
      if (!before || from === undefined || to === undefined) return [];
      const y1 = (from + 0.5) * ROW;
      const y2 = (to + 0.5) * ROW;
      return [
        {
          // Rows move at once when a group folds, so the arrows do, too.
          key: `${other}>${task.id}:${from}:${to}`,
          d: arrowPath(boxOf(before).right, y1, boxOf(task).left, y2),
          x: boxOf(task).left,
          y: y2,
          early: tooEarly(task, before),
        },
      ];
    }),
  );

  const transition = reduced ? { duration: 0 } : spring.snappy;

  function commit(task: GanttTask, mode: DragMode, by: number) {
    const next = moved(task, mode, by);
    if (dayOf(next.start) === dayOf(task.start) && dayOf(next.end) === dayOf(task.end)) return;
    onTaskChange?.(next);
    const early = (next.after ?? []).some((other) => {
      const before = byId.get(other);
      return before && tooEarly(next, before);
    });
    setAnnouncement(
      `${task.name}: ${datesOf(next)}${early ? ", before something it waits for is done" : ""}`,
    );
  }

  const dragDays = (current: Drag, clientX: number) =>
    Math.round((clientX - current.x + (scroller.current?.scrollLeft ?? 0) - current.scroll) / px);

  // A click comes after a drag, too, and isn't meant as one.
  const draggedAt = React.useRef(false);

  const barProps = (task: GanttTask) => {
    const editable = Boolean(onTaskChange);
    if (!editable && !onTaskClick) return { role: "img" };
    return {
      role: "button",
      tabIndex: 0,
      "aria-describedby": editable ? `${id}-help` : undefined,
      onClick: () => {
        if (!draggedAt.current) onTaskClick?.(task);
      },
      onKeyDown: (event: React.KeyboardEvent) => {
        const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (editable && by && event.altKey) {
          event.preventDefault();
          commit(task, event.shiftKey && !task.milestone ? "end" : "move", by);
        } else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onTaskClick?.(task);
        }
      },
      ...(editable && {
        onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
          if (event.button !== 0) return;
          const edge = (event.target as Element).closest<HTMLElement>("[data-edge]")?.dataset.edge;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          draggedAt.current = false;
          setDrag({
            id: task.id,
            mode: (edge as DragMode | undefined) ?? "move",
            x: event.clientX,
            scroll: scroller.current?.scrollLeft ?? 0,
            days: 0,
          });
        },
        onPointerMove: (event: React.PointerEvent) => {
          if (drag?.id !== task.id) return;
          if (Math.abs(event.clientX - drag.x) > 3) draggedAt.current = true;
          const next = dragDays(drag, event.clientX);
          if (next !== drag.days) setDrag({ ...drag, days: next });
        },
        onPointerUp: (event: React.PointerEvent) => {
          if (drag?.id !== task.id) return;
          setDrag(null);
          const original = tasks.find((item) => item.id === task.id);
          if (original) commit(original, drag.mode, dragDays(drag, event.clientX));
        },
        onPointerCancel: () => setDrag(null),
      }),
    };
  };

  // Escape puts back what's being dragged.
  const dragging = drag !== null;
  React.useEffect(() => {
    if (!dragging) return;
    const cancel = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrag(null);
    };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [dragging]);

  const renderBar = (task: GanttTask) => {
    const { left, right } = boxOf(task);
    const progress = Math.min(100, Math.max(0, task.progress ?? 0));
    const active = drag?.id === task.id;
    const waits = (task.after ?? []).flatMap((other) => byId.get(other)?.name ?? []);
    const name = [
      task.name,
      datesOf(task),
      task.milestone ? "milestone" : task.progress !== undefined && `${progress}% done`,
      waits.length > 0 && `after ${waits.join(" and ")}`,
    ]
      .filter(Boolean)
      .join(", ");
    const handle =
      "absolute inset-y-0 z-1 w-2.5 cursor-ew-resize touch-none opacity-0 transition-opacity duration-(--duration-fast) group-hover/bar:opacity-100 after:absolute after:inset-y-1.5 after:left-1 after:w-0.5 after:rounded-full after:bg-foreground/50";
    return (
      <motion.div
        data-slot="gantt-bar"
        data-dragging={active || undefined}
        aria-label={name}
        initial={reduced ? false : { left, width: 0, opacity: 0 }}
        animate={{ left, width: right - left, opacity: 1 }}
        transition={transition}
        {...barProps(task)}
        className={cn(
          "group/bar absolute top-2 h-6 outline-none select-none",
          colors[task.color ?? "primary"],
          onTaskClick && "cursor-pointer",
          onTaskChange && "cursor-grab touch-pan-y data-dragging:z-1 data-dragging:cursor-grabbing",
        )}
      >
        {task.milestone ? (
          <span className="absolute inset-[3px] rotate-45 rounded-[3px] bg-current group-focus-visible/bar:ring-2 group-focus-visible/bar:ring-ring group-focus-visible/bar:ring-offset-2 group-focus-visible/bar:ring-offset-surface" />
        ) : (
          <span className="absolute inset-x-px inset-y-0 overflow-hidden rounded-md bg-surface transition-shadow duration-(--duration-fast) group-focus-visible/bar:ring-2 group-focus-visible/bar:ring-ring group-data-dragging/bar:shadow-lg">
            <span className="absolute inset-0 rounded-[inherit] border border-current/50 bg-current/20" />
            <motion.span
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={reduced ? { duration: 0 } : spring.smooth}
              className="absolute inset-y-0 left-0 bg-current/45"
            />
            {task.progress !== undefined && right - left >= 48 && (
              <span className="absolute inset-y-0 left-2.5 flex items-center text-xs font-medium text-foreground tabular-nums">
                {progress}%
              </span>
            )}
          </span>
        )}
        {onTaskChange && !task.milestone && (
          <>
            <span data-edge="start" className={cn(handle, "left-0")} />
            <span data-edge="end" className={cn(handle, "right-0")} />
          </>
        )}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 left-full z-1 ml-3 -translate-y-1/2 rounded-sm bg-surface px-1.5 py-0.5 text-xs whitespace-nowrap text-foreground opacity-0 transition-opacity duration-(--duration-fast)",
            "group-hover/bar:opacity-100 group-focus-visible/bar:opacity-100 group-data-dragging/bar:opacity-100",
          )}
        >
          {datesOf(task)}
        </span>
      </motion.div>
    );
  };

  const renderSummary = (inside: GanttTask[]) => {
    const boxes = inside.map(boxOf);
    const left = Math.min(...boxes.map((box) => box.left));
    const right = Math.max(...boxes.map((box) => box.right));
    return (
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ left, width: right - left }}
        transition={transition}
        className="absolute top-4 h-2 rounded-full bg-foreground/20"
      />
    );
  };

  const nameCell =
    "sticky left-0 z-10 flex w-(--gantt-names) shrink-0 items-center border-r bg-surface";

  return (
    <div
      data-slot="gantt"
      data-zoom={zoom}
      className={cn(
        "@container w-full min-w-0 overflow-hidden rounded-xl border bg-surface text-sm text-surface-foreground",
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-2 border-b py-1.5 pr-2 pl-4">
        <span className="mr-auto min-w-0 truncate font-medium">{label}</span>
        <button
          type="button"
          disabled={today === null || today < span.start || today >= end}
          onClick={() => today !== null && scrollToDay(today, reduced ? "auto" : "smooth")}
          className="h-8 cursor-pointer rounded-md border px-2.5 text-xs font-medium outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          Today
        </button>
        <ToggleGroup
          type="single"
          size="sm"
          aria-label="Scale"
          value={zoom}
          onValueChange={(next) => {
            if (!next) return;
            setUncontrolledZoom(next as GanttZoom);
            onZoomChange?.(next as GanttZoom);
          }}
        >
          <ToggleGroupItem value="day">Day</ToggleGroupItem>
          <ToggleGroupItem value="week">Week</ToggleGroupItem>
          <ToggleGroupItem value="month">Month</ToggleGroupItem>
        </ToggleGroup>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a <section> would be no different, and this is a scroll box */}
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: lets the keyboard scroll it
        tabIndex={0}
        style={{
          maxHeight,
          // Until it's drawn, hold the height it will have.
          minHeight: mounted ? undefined : `min(${HEADER + rows.length * ROW}px, 100vh)`,
          scrollPaddingTop: HEADER,
        }}
        className="scroll-pl-(--gantt-names) overflow-auto overscroll-x-contain outline-none [--gantt-names:8rem] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset @xl:[--gantt-names:14rem]"
      >
        {mounted && (
          <div className="w-max min-w-full">
            <div
              aria-hidden="true"
              style={{ height: HEADER }}
              className="sticky top-0 z-20 flex border-b bg-surface text-xs"
            >
              <div
                ref={corner}
                className={cn(nameCell, "z-20 px-4 font-medium text-muted-foreground")}
              >
                Task
              </div>
              <div className="relative" style={{ width }}>
                {top.map((tick) => (
                  <div
                    key={tick.day}
                    style={{ left: x(tick.day), width: tick.days * px }}
                    className="absolute top-0 h-6 border-l first:border-l-0"
                  >
                    {/* Stays in view for as long as its month does. */}
                    <span className="sticky left-(--gantt-names) inline-block max-w-full truncate px-2 leading-6 font-medium">
                      {/* A few days of a month have no room for its name. */}
                      {tick.days * px >= 44 && tick.label}
                    </span>
                  </div>
                ))}
                {bottom.map((tick) => {
                  const now = today >= tick.day && today < tick.day + tick.days;
                  return (
                    <div
                      key={tick.day}
                      style={{ left: x(tick.day), width: tick.days * px }}
                      className="absolute bottom-0 flex h-7 items-center justify-center overflow-hidden text-muted-foreground tabular-nums"
                    >
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5",
                          now && "bg-primary font-medium text-primary-foreground",
                        )}
                      >
                        {tick.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-(--gantt-names)"
                style={{ width }}
              >
                {zoom !== "month" && (
                  <div
                    className="absolute inset-0 text-foreground/4"
                    // Weekends, as one repeating picture a week wide.
                    style={{
                      backgroundImage: `linear-gradient(to right, currentColor ${2 * px}px, transparent 0)`,
                      backgroundSize: `${7 * px}px 100%`,
                      backgroundPositionX: x(startOfWeek(span.start, 6)),
                    }}
                  />
                )}
                {(zoom === "month" ? bottom : top).slice(1).map((tick) => (
                  <div
                    key={tick.day}
                    style={{ left: x(tick.day) }}
                    className="absolute inset-y-0 w-px bg-border"
                  />
                ))}
                {today >= span.start && today < end && (
                  <div
                    data-slot="gantt-today"
                    style={{ left: x(today) + px / 2 }}
                    className="absolute inset-y-0 w-px bg-primary/70"
                  />
                )}
                <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
                  {arrows.map((arrow) => (
                    <motion.g
                      key={arrow.key}
                      data-early={arrow.early || undefined}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: duration.slow, ease: ease.smooth, delay: 0.15 }}
                      className={cn(
                        "transition-colors duration-(--duration-base)",
                        arrow.early ? "text-destructive" : "text-muted-foreground/70",
                      )}
                    >
                      <motion.path
                        initial={false}
                        animate={{ d: arrow.d }}
                        transition={transition}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        strokeLinejoin="round"
                      />
                      <motion.path
                        initial={false}
                        animate={{
                          d: `M ${arrow.x - 5} ${arrow.y - 4} L ${arrow.x} ${arrow.y} L ${arrow.x - 5} ${arrow.y + 4}`,
                        }}
                        transition={transition}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </motion.g>
                  ))}
                </svg>
              </div>
              {/* biome-ignore lint/a11y/useSemanticElements: keeps its role with list styles removed */}
              <div role="list" aria-label="Tasks">
                {rows.map((row) => (
                  // biome-ignore lint/a11y/useSemanticElements: as above
                  <div
                    key={row.type === "group" ? `group-${row.name}` : row.task.id}
                    role="listitem"
                    style={{ height: ROW }}
                    className="flex transition-opacity duration-(--duration-base) ease-(--ease-smooth) starting:opacity-0"
                  >
                    {row.type === "group" ? (
                      <div className={nameCell}>
                        <button
                          type="button"
                          aria-expanded={row.open}
                          onClick={() =>
                            setClosed((current) => {
                              const next = new Set(current);
                              if (!next.delete(row.name)) next.add(row.name);
                              return next;
                            })
                          }
                          className="flex size-full cursor-pointer items-center gap-1.5 px-3 text-left font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.75}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={cn(
                              "size-3.5 shrink-0 text-muted-foreground [transition:rotate_var(--duration-slow)_var(--ease-spring)]",
                              row.open && "rotate-90",
                            )}
                          >
                            <path d="m6 4 4 4-4 4" />
                          </svg>
                          <span className="truncate">{row.name}</span>
                        </button>
                      </div>
                    ) : (
                      <div
                        // The bar says the name as well.
                        aria-hidden="true"
                        className={cn(nameCell, row.task.group ? "pr-3 pl-8" : "px-4")}
                      >
                        <span className="truncate" title={row.task.name}>
                          {row.task.name}
                        </span>
                      </div>
                    )}
                    <div className="relative shrink-0" style={{ width }}>
                      {row.type === "group" ? renderSummary(row.tasks) : renderBar(row.task)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      {onTaskChange && (
        <p id={`${id}-help`} className="sr-only">
          Press Alt with the Left or Right arrow key to move it a day, and Alt+Shift to change its
          end.
        </p>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

export { Gantt, type GanttColor, type GanttProps, type GanttTask, type GanttZoom };
