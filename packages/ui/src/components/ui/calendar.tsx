// biome-ignore-all lint/a11y/useSemanticElements: the month is an ARIA grid of divs, not a <table>, so whole months can slide in and out
// biome-ignore-all lint/a11y/useFocusableInteractive: rows and headers hold the focusable days
"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A month grid for picking a date or a range of dates. No date library needed: it works with
 * plain `Date`s at local midnight and formats with `Intl`.
 *
 *   <Calendar selected={date} onSelect={setDate} />
 *   <Calendar mode="range" selected={range} onSelect={setRange} minDate={today} />
 *
 * Months slide in from the side you're heading to, the selected day's circle slides to the
 * new day, and a range fills in as you point at its end. The arrow keys move by day and
 * week, Page Up and Page Down by month (with Shift, by year), Home and End to the week's ends.
 * Pass `months={2}` to show two months side by side, which helps with ranges.
 *
 * Month and weekday names follow `locale` ("en-US" unless you pass one), and so does the
 * first day of the week, unless you set `weekStartsOn`.
 */

type DateRange = { from?: Date; to?: Date };

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
/** Same day in another month, or that month's last day when it is shorter. */
function addMonths(date: Date, months: number) {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), lastDay));
}
const sameDay = (a?: Date | null, b?: Date | null) =>
  !!a && !!b && startOfDay(a).getTime() === startOfDay(b).getTime();
const sameMonth = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
/** Whole months from one date's month to another's. */
const monthsBetween = (a: Date, b: Date) =>
  (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
const monthKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}`;
const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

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

type SingleProps = {
  mode?: "single";
  selected?: Date | null;
  defaultSelected?: Date | null;
  onSelect?: (date: Date) => void;
};

type RangeProps = {
  mode: "range";
  selected?: DateRange;
  defaultSelected?: DateRange;
  onSelect?: (range: DateRange) => void;
};

type CalendarProps = Omit<React.ComponentProps<"div">, "onSelect" | "defaultValue"> &
  (SingleProps | RangeProps) & {
    /** The month shown, to control it. Any day in the month will do. */
    month?: Date;
    defaultMonth?: Date;
    onMonthChange?: (month: Date) => void;
    /** How many months to show, starting with `month`. Default 1. */
    months?: number;
    /** Days before this can't be picked, and months before it can't be shown. */
    minDate?: Date;
    maxDate?: Date;
    /** Rules out other days, e.g. weekends. */
    disabled?: (date: Date) => boolean;
    /** 0 for Sunday, 1 for Monday… Defaults to the locale's first day. */
    weekStartsOn?: number;
    /** A BCP 47 tag such as "pt-PT", for month and weekday names. */
    locale?: string;
    /**
     * Show the days of the months before and after, dimmed, to fill the weeks. On by default
     * for a single month. With more, the same day would show twice.
     */
    showOutsideDays?: boolean;
  };

function Calendar(props: CalendarProps) {
  const {
    mode = "single",
    selected: selectedProp,
    defaultSelected,
    onSelect,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    months = 1,
    minDate,
    maxDate,
    disabled,
    weekStartsOn,
    locale = "en-US",
    showOutsideDays = months === 1,
    className,
    onKeyDown,
    ...rest
  } = props;
  const range = mode === "range";

  const [uncontrolledSelected, setUncontrolledSelected] = React.useState<
    Date | DateRange | null | undefined
  >(defaultSelected);
  const selected = selectedProp === undefined ? uncontrolledSelected : selectedProp;
  const single = range ? null : ((selected as Date | null | undefined) ?? null);
  const span = range ? ((selected as DateRange | undefined) ?? {}) : {};

  const [initialMonth] = React.useState(() => {
    const wanted = startOfMonth(
      defaultMonth ?? monthProp ?? single ?? span.from ?? minDate ?? new Date(),
    );
    if (!maxDate || months === 1) return wanted;
    // Don't spend a place on months past maxDate.
    const latest = addMonths(startOfMonth(maxDate), 1 - months);
    return wanted > latest ? latest : wanted;
  });
  const [uncontrolledMonth, setUncontrolledMonth] = React.useState(initialMonth);
  const month = monthProp ? startOfMonth(monthProp) : uncontrolledMonth;
  const [direction, setDirection] = React.useState(0);
  // Keyboard focus starts on the chosen day, else today if it's in view, else the 1st,
  // nudged inside minDate and maxDate.
  const [focusDate, setFocusDate] = React.useState<Date>(() => {
    const now = startOfDay(new Date());
    let start =
      single ??
      span.from ??
      (monthsBetween(initialMonth, now) >= 0 && monthsBetween(initialMonth, now) < months
        ? now
        : initialMonth);
    if (minDate && start < startOfDay(minDate)) start = startOfDay(minDate);
    if (maxDate && start > startOfDay(maxDate)) start = startOfDay(maxDate);
    return start;
  });
  const [hovered, setHovered] = React.useState<Date | null>(null);
  // Set on mount, so the server and the browser agree on the first render.
  const [today, setToday] = React.useState<Date | null>(null);
  React.useEffect(() => setToday(startOfDay(new Date())), []);

  const grid = React.useRef<HTMLDivElement>(null);
  const shouldFocus = React.useRef(false);
  const captionId = React.useId();

  const firstWeekday = weekStartsOn ?? firstDayOfWeek(locale);
  const min = minDate ? startOfDay(minDate) : null;
  const max = maxDate ? startOfDay(maxDate) : null;
  const isDisabled = (date: Date) =>
    (min !== null && date < min) || (max !== null && date > max) || (disabled?.(date) ?? false);

  const formats = React.useMemo(
    () => ({
      caption: new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: "short" }),
      weekdayLong: new Intl.DateTimeFormat(locale, { weekday: "long" }),
      day: new Intl.DateTimeFormat(locale, { dateStyle: "full" }),
      number: new Intl.NumberFormat(locale),
    }),
    [locale],
  );

  function showMonth(next: Date) {
    const target = startOfMonth(next);
    if (sameMonth(target, month)) return;
    setDirection(target > month ? 1 : -1);
    if (!monthProp) setUncontrolledMonth(target);
    onMonthChange?.(target);
  }

  const inView = (date: Date) => {
    const offset = monthsBetween(month, date);
    return offset >= 0 && offset < months;
  };

  /** Brings a day's month into view, moving no further than needed. */
  function reveal(date: Date) {
    if (inView(date)) return;
    showMonth(date < month ? date : addMonths(startOfMonth(date), 1 - months));
  }

  function moveFocus(next: Date) {
    if (min && next < min) next = min;
    if (max && next > max) next = max;
    setFocusDate(next);
    reveal(next);
    shouldFocus.current = true;
  }

  // Keyboard moves focus with state; move the browser's focus once the day is on screen.
  React.useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    grid.current
      ?.querySelector<HTMLButtonElement>(`[data-day="${dayKey(focusDate)}"]:not([data-outside])`)
      ?.focus();
  });

  function choose(date: Date) {
    if (isDisabled(date)) return;
    setFocusDate(date);
    reveal(date);
    if (!range) {
      if (selectedProp === undefined) setUncontrolledSelected(date);
      (onSelect as SingleProps["onSelect"])?.(date);
      return;
    }
    const next: DateRange =
      !span.from || span.to
        ? { from: date, to: undefined }
        : date < span.from
          ? { from: date, to: span.from }
          : { from: span.from, to: date };
    if (selectedProp === undefined) setUncontrolledSelected(next);
    (onSelect as RangeProps["onSelect"])?.(next);
  }

  // The range drawn: the chosen one, or from its start to the day under the pointer.
  const previewEnd = range && span.from && !span.to ? hovered : null;
  const bandFrom = span.from && previewEnd && previewEnd < span.from ? previewEnd : span.from;
  const bandTo =
    span.to ?? (previewEnd && span.from && previewEnd > span.from ? previewEnd : span.from);

  const shown = Array.from({ length: months }, (_, index) => {
    const first = addMonths(month, index);
    const firstDay = addDays(first, -((first.getDay() - firstWeekday + 7) % 7));
    return {
      first,
      weeks: Array.from({ length: 6 }, (_, week) =>
        Array.from({ length: 7 }, (_, day) => addDays(firstDay, week * 7 + day)),
      ),
    };
  });
  const focusInView = inView(focusDate) ? focusDate : month;

  const canGoBack = !min || startOfMonth(min) < month;
  const canGoForward = !max || startOfMonth(max) > addMonths(month, months - 1);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    if (!target.dataset.day) return;
    const from = focusInView;
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(from, -1),
      ArrowRight: () => addDays(from, 1),
      ArrowUp: () => addDays(from, -7),
      ArrowDown: () => addDays(from, 7),
      Home: () => addDays(from, -((from.getDay() - firstWeekday + 7) % 7)),
      End: () => addDays(from, 6 - ((from.getDay() - firstWeekday + 7) % 7)),
      PageUp: () => addMonths(from, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(from, event.shiftKey ? 12 : 1),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    moveFocus(move());
  };

  const navButton =
    "inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40";

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: arrow keys bubble up from the day buttons
    <div
      data-slot="calendar"
      data-mode={mode}
      className={cn("inline-grid w-fit gap-3 p-3 select-none", className)}
      onKeyDown={handleKeyDown}
      {...rest}
    >
      <div ref={grid} className="relative">
        <button
          type="button"
          aria-label="Previous month"
          disabled={!canGoBack}
          onClick={() => showMonth(addMonths(month, -1))}
          className={cn(navButton, "absolute top-0 left-0 z-10")}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4"
          >
            <path d="m10 4-4 4 4 4" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Next month"
          disabled={!canGoForward}
          onClick={() => showMonth(addMonths(month, 1))}
          className={cn(navButton, "absolute top-0 right-0 z-10")}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4"
          >
            <path d="m6 4 4 4-4 4" />
          </svg>
        </button>
        <div className="flex flex-col gap-6 sm:flex-row">
          {shown.map(({ first, weeks }, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: each place stays put while months slide through it
            <div key={index} className="grid gap-3">
              <div className="relative mx-9 grid h-8 place-items-center overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                  <motion.span
                    key={monthKey(first)}
                    id={`${captionId}-${index}`}
                    aria-live="polite"
                    custom={direction}
                    variants={slide(8)}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="text-sm font-medium"
                  >
                    {formats.caption.format(first)}
                  </motion.span>
                </AnimatePresence>
              </div>
              <div role="grid" aria-labelledby={`${captionId}-${index}`} className="grid gap-1">
                <div role="row" className="grid grid-cols-7">
                  {weeks[0]?.map((date) => (
                    <span
                      key={date.getDay()}
                      role="columnheader"
                      aria-label={formats.weekdayLong.format(date)}
                      className="flex h-8 items-center justify-center text-xs font-normal text-muted-foreground"
                    >
                      {formats.weekday.format(date).slice(0, 2)}
                    </span>
                  ))}
                </div>
                <div className="relative overflow-hidden">
                  <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                    <motion.div
                      key={monthKey(first)}
                      custom={direction}
                      variants={slide(24)}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      role="rowgroup"
                      className="grid gap-1"
                      onMouseLeave={() => setHovered(null)}
                    >
                      <LayoutGroup id={`${captionId}-${index}-${monthKey(first)}`}>
                        {weeks.map((week) => (
                          <div
                            key={dayKey(week[0] as Date)}
                            role="row"
                            className="grid grid-cols-7"
                          >
                            {week.map((date, column) => {
                              const outside = !sameMonth(date, first);
                              if (outside && !showOutsideDays) {
                                return (
                                  <div key={dayKey(date)} role="gridcell" className="size-9" />
                                );
                              }
                              const off = isDisabled(date);
                              const isToday = sameDay(date, today);
                              const isStart = range && sameDay(date, bandFrom);
                              const isEnd = range && sameDay(date, bandTo);
                              const inBand =
                                range &&
                                !!bandFrom &&
                                !!bandTo &&
                                date >= bandFrom &&
                                date <= bandTo;
                              const isSelected = range
                                ? (sameDay(date, span.from) || sameDay(date, span.to)) && !outside
                                : sameDay(date, single) && !outside;
                              const isPreviewEnd =
                                range && sameDay(date, previewEnd) && !isSelected;
                              const focusable = !outside && sameDay(date, focusInView);
                              const singleDayBand = sameDay(bandFrom, bandTo);

                              return (
                                <div
                                  key={dayKey(date)}
                                  role="gridcell"
                                  aria-selected={isSelected || (inBand && !outside) || undefined}
                                  className="relative flex h-9 items-center justify-center"
                                >
                                  {inBand && !outside && !singleDayBand && (
                                    <span
                                      aria-hidden="true"
                                      className={cn(
                                        "absolute inset-y-0 bg-accent transition-opacity duration-(--duration-fast) starting:opacity-0",
                                        isStart
                                          ? "right-0 left-1/2"
                                          : isEnd
                                            ? "right-1/2 left-0"
                                            : "inset-x-0",
                                        !isStart && column === 0 && "rounded-l-md",
                                        !isEnd && column === 6 && "rounded-r-md",
                                        !previewEnd || span.to ? "" : "bg-accent/60",
                                      )}
                                    />
                                  )}
                                  <button
                                    type="button"
                                    data-day={dayKey(date)}
                                    data-outside={outside || undefined}
                                    data-today={isToday || undefined}
                                    tabIndex={focusable ? 0 : -1}
                                    aria-label={formats.day.format(date)}
                                    aria-current={isToday ? "date" : undefined}
                                    aria-disabled={off || undefined}
                                    onClick={() => choose(date)}
                                    onMouseEnter={() => range && setHovered(date)}
                                    onFocus={() => {
                                      if (!outside) setFocusDate(date);
                                    }}
                                    className={cn(
                                      "relative inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-sm tabular-nums outline-none",
                                      "transition-colors duration-(--duration-fast) ease-(--ease-smooth)",
                                      "hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
                                      outside && "text-muted-foreground/50",
                                      isToday && !isSelected && "font-semibold text-primary",
                                      off &&
                                        "pointer-events-none text-muted-foreground/40 line-through",
                                      isSelected &&
                                        "text-primary-foreground hover:bg-transparent hover:text-primary-foreground",
                                      isPreviewEnd && "ring-1 ring-ring ring-inset",
                                    )}
                                  >
                                    {isSelected &&
                                      (range ? (
                                        <motion.span
                                          aria-hidden="true"
                                          initial={{ scale: 0.6, opacity: 0 }}
                                          animate={{ scale: 1, opacity: 1 }}
                                          transition={spring.bouncy}
                                          className="absolute inset-0 rounded-md bg-primary"
                                        />
                                      ) : (
                                        <motion.span
                                          aria-hidden="true"
                                          layoutId="calendar-selected"
                                          transition={spring.snappy}
                                          className="absolute inset-0 rounded-md bg-primary shadow-sm"
                                        />
                                      ))}
                                    <span className="relative">
                                      {formats.number.format(date.getDate())}
                                    </span>
                                    {isToday && (
                                      <span
                                        aria-hidden="true"
                                        className={cn(
                                          "absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full",
                                          isSelected ? "bg-primary-foreground" : "bg-primary",
                                        )}
                                      />
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </LayoutGroup>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Enter from the side we're heading to, leave towards the other. */
const slide = (distance: number) => ({
  enter: (direction: number) => ({ x: direction * distance, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: duration.base, ease: ease.smooth } },
  exit: (direction: number) => ({
    x: direction * -distance,
    opacity: 0,
    transition: { duration: duration.fast, ease: ease.smooth },
  }),
});

export { Calendar, type CalendarProps, type DateRange };
