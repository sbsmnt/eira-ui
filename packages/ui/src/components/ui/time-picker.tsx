"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A time of day, typed or picked.
 *
 *   <TimePicker label="Start time" value={time} onValueChange={setTime} />
 *   <TimePicker label="Alarm" hourCycle={12} minuteStep={5} defaultValue="07:30" />
 *
 * It's a field with a segment for hours, minutes and, on a 12-hour clock, AM/PM, like the
 * browser's own. Type digits and it moves on by itself; Up and Down change a segment and wrap
 * round, Left and Right move between them, Backspace clears one. Digits roll up or down as
 * they change. The clock button opens columns of hours and minutes to pick from. The value is
 * always "HH:mm" on a 24-hour clock, or null while incomplete; pass `name` to send it with a
 * form.
 */

type TimePickerProps = {
  /** Names the field for screen readers. */
  label: string;
  /** "HH:mm", 24-hour. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** 12 shows AM/PM. Defaults to the locale's clock. */
  hourCycle?: 12 | 24;
  /** Minutes step by this much with the arrow keys and in the list. Default 1. */
  minuteStep?: number;
  locale?: string;
  disabled?: boolean;
  invalid?: boolean;
  name?: string;
  id?: string;
  className?: string;
};

type Parts = { hour: number | null; minute: number | null };
type Segment = "hour" | "minute" | "period";

function parse(value: string | null | undefined): Parts {
  const match = value?.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return { hour: null, minute: null };
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return { hour: null, minute: null };
  return { hour, minute };
}

function serialise({ hour, minute }: Parts) {
  if (hour === null || minute === null) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

const pad = (n: number) => String(n).padStart(2, "0");
const wrap = (n: number, size: number) => ((n % size) + size) % size;

function localeCycle(locale?: string): 12 | 24 {
  try {
    const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    return cycle === "h11" || cycle === "h12" ? 12 : 24;
  } catch {
    return 24;
  }
}

/** Text that rolls up or down as it changes. */
function Rolling({ text, direction }: { text: string; direction: number }) {
  const reduced = useReducedMotionConfig();
  return (
    <span className="relative inline-grid overflow-hidden">
      <AnimatePresence initial={false} custom={direction}>
        <motion.span
          key={text}
          custom={direction}
          className="col-start-1 row-start-1"
          variants={{
            enter: (d: number) =>
              reduced ? { opacity: 0 } : { y: d >= 0 ? "70%" : "-70%", opacity: 0 },
            center: { y: 0, opacity: 1 },
            exit: (d: number) =>
              reduced ? { opacity: 0 } : { y: d >= 0 ? "-70%" : "70%", opacity: 0 },
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={spring.snappy}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Clock() {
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
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}

function TimePicker({
  label,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  hourCycle,
  minuteStep = 1,
  locale,
  disabled = false,
  invalid = false,
  name,
  id,
  className,
}: TimePickerProps) {
  const cycle = hourCycle ?? localeCycle(locale);
  const controlled = valueProp !== undefined;
  // Keep the parts here, so a half-typed time stays on screen while the value is null.
  const [parts, setParts] = React.useState<Parts>(() =>
    parse(controlled ? valueProp : defaultValue),
  );
  const [period, setPeriod] = React.useState<"AM" | "PM">(() => {
    const hour = parse(controlled ? valueProp : defaultValue).hour;
    return hour !== null && hour >= 12 ? "PM" : "AM";
  });
  const lastValue = React.useRef(serialise(parts));
  React.useEffect(() => {
    if (!controlled || valueProp === lastValue.current) return;
    const next = parse(valueProp);
    lastValue.current = serialise(next);
    setParts(next);
    if (next.hour !== null) setPeriod(next.hour >= 12 ? "PM" : "AM");
  }, [controlled, valueProp]);

  const [direction, setDirection] = React.useState(1);
  const [open, setOpen] = React.useState(false);
  const refs = {
    hour: React.useRef<HTMLSpanElement>(null),
    minute: React.useRef<HTMLSpanElement>(null),
    period: React.useRef<HTMLSpanElement>(null),
  };
  const typed = React.useRef("");
  const order: Segment[] = cycle === 12 ? ["hour", "minute", "period"] : ["hour", "minute"];

  const commit = (next: Parts) => {
    setParts(next);
    const serialised = serialise(next);
    if (serialised !== lastValue.current) {
      lastValue.current = serialised;
      onValueChange?.(serialised);
    }
  };

  // On a 12-hour clock the hour segment shows 1–12, and AM/PM decides the 24-hour value.
  const shownHour = (hour: number) => (cycle === 12 ? (hour % 12 === 0 ? 12 : hour % 12) : hour);
  const to24 = (hour12: number, p: "AM" | "PM") => (hour12 % 12) + (p === "PM" ? 12 : 0);

  const focus = (segment: Segment | undefined) => {
    typed.current = "";
    if (segment) refs[segment].current?.focus();
  };
  const move = (from: Segment, by: number) => focus(order[order.indexOf(from) + by]);

  const step = (segment: Segment, by: number) => {
    setDirection(by);
    if (segment === "period") {
      const next = period === "AM" ? "PM" : "AM";
      setPeriod(next);
      if (parts.hour !== null) commit({ ...parts, hour: wrap(parts.hour + 12, 24) });
      return;
    }
    if (segment === "hour") {
      // From empty, Up starts at the first hour and Down at the last.
      if (parts.hour === null) {
        const hour = cycle === 12 ? to24(by > 0 ? 1 : 12, period) : by > 0 ? 0 : 23;
        commit({ ...parts, hour });
        return;
      }
      const hour = wrap(parts.hour + by, 24);
      if (cycle === 12) setPeriod(hour >= 12 ? "PM" : "AM");
      commit({ ...parts, hour });
      return;
    }
    const base = parts.minute ?? (by > 0 ? -minuteStep : 0);
    commit({
      ...parts,
      minute: wrap(Math.round((base + by * minuteStep) / minuteStep) * minuteStep, 60),
    });
  };

  const onKeyDown = (event: React.KeyboardEvent, segment: Segment) => {
    const keys: Record<string, () => void> = {
      ArrowUp: () => step(segment, 1),
      ArrowDown: () => step(segment, -1),
      ArrowRight: () => move(segment, 1),
      ArrowLeft: () => move(segment, -1),
      Backspace: () => {
        typed.current = "";
        if (segment === "hour") commit({ ...parts, hour: null });
        else if (segment === "minute") commit({ ...parts, minute: null });
        else move(segment, -1);
      },
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
      return;
    }
    if (segment === "period") {
      const key = event.key.toLowerCase();
      if (key === "a" || key === "p") {
        event.preventDefault();
        const next = key === "a" ? "AM" : "PM";
        setDirection(next === "PM" ? 1 : -1);
        setPeriod(next);
        if (parts.hour !== null) commit({ ...parts, hour: to24(shownHour(parts.hour), next) });
      }
      return;
    }
    if (!/^\d$/.test(event.key)) return;
    event.preventDefault();
    // Typing builds a two-digit number; once no further digit could fit, move on.
    const text = (typed.current + event.key).slice(-2);
    const number = Number(text);
    const max = segment === "hour" ? (cycle === 12 ? 12 : 23) : 59;
    const value = number > max ? Number(event.key) : number;
    typed.current = number > max ? event.key : text;
    setDirection(1);
    if (segment === "hour") {
      commit({ ...parts, hour: cycle === 12 ? to24(value === 0 ? 12 : value, period) : value });
    } else {
      commit({ ...parts, minute: value });
    }
    const done = typed.current.length === 2 || value * 10 > max;
    if (done) move(segment, 1);
  };

  const segmentClass = cn(
    "rounded px-0.5 tabular-nums outline-none caret-transparent",
    "focus:bg-primary focus:text-primary-foreground",
    disabled && "pointer-events-none",
  );

  const segment = (
    kind: Segment,
    text: string | null,
    placeholder: string,
    props: React.HTMLAttributes<HTMLSpanElement>,
  ) => (
    <span
      ref={refs[kind]}
      role="spinbutton"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled || undefined}
      onKeyDown={(event) => onKeyDown(event, kind)}
      onBlur={() => {
        typed.current = "";
      }}
      className={cn(segmentClass, text === null && "text-muted-foreground")}
      {...props}
    >
      {text === null ? placeholder : <Rolling text={text} direction={direction} />}
    </span>
  );

  const hourText = parts.hour === null ? null : pad(shownHour(parts.hour));
  const minuteText = parts.minute === null ? null : pad(parts.minute);
  const serialised = serialise(parts);

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset brings a border and legend it doesn't want
    <div
      id={id}
      role="group"
      aria-label={label}
      aria-invalid={invalid || undefined}
      data-slot="time-picker"
      data-disabled={disabled || undefined}
      className={cn(
        "inline-flex h-10 items-center gap-1 rounded-md border border-input bg-background pr-1 pl-3 text-sm shadow-xs",
        "transition-[border-color,box-shadow] duration-(--duration-fast)",
        "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/25",
        invalid &&
          "border-destructive focus-within:border-destructive focus-within:ring-destructive/25",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <span className="flex items-center font-mono">
        {segment("hour", hourText, "--", {
          "aria-label": "Hours",
          "aria-valuemin": cycle === 12 ? 1 : 0,
          "aria-valuemax": cycle === 12 ? 12 : 23,
          "aria-valuenow": parts.hour === null ? undefined : shownHour(parts.hour),
          "aria-valuetext": hourText ?? "Empty",
        } as React.HTMLAttributes<HTMLSpanElement>)}
        <span aria-hidden="true" className="text-muted-foreground">
          :
        </span>
        {segment("minute", minuteText, "--", {
          "aria-label": "Minutes",
          "aria-valuemin": 0,
          "aria-valuemax": 59,
          "aria-valuenow": parts.minute ?? undefined,
          "aria-valuetext": minuteText ?? "Empty",
        } as React.HTMLAttributes<HTMLSpanElement>)}
        {cycle === 12 && (
          <>
            <span aria-hidden="true" className="w-1" />
            {segment("period", period, "AM", {
              "aria-label": "AM or PM",
              "aria-valuetext": period,
            } as React.HTMLAttributes<HTMLSpanElement>)}
          </>
        )}
      </span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            aria-label={`Choose ${label.toLowerCase()}`}
            className="ml-auto grid size-8 cursor-pointer place-items-center rounded text-muted-foreground transition-colors duration-(--duration-fast) outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
          >
            <Clock />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-1.5">
          <TimeColumns
            cycle={cycle}
            minuteStep={minuteStep}
            parts={parts}
            period={period}
            onPick={(next, nextPeriod) => {
              setDirection(1);
              if (nextPeriod) setPeriod(nextPeriod);
              commit(next);
            }}
            to24={to24}
            shownHour={shownHour}
          />
        </PopoverContent>
      </Popover>
      {name && <input type="hidden" name={name} value={serialised ?? ""} />}
    </div>
  );
}

function TimeColumns({
  cycle,
  minuteStep,
  parts,
  period,
  onPick,
  to24,
  shownHour,
}: {
  cycle: 12 | 24;
  minuteStep: number;
  parts: Parts;
  period: "AM" | "PM";
  onPick: (next: Parts, period?: "AM" | "PM") => void;
  to24: (hour12: number, period: "AM" | "PM") => number;
  shownHour: (hour: number) => number;
}) {
  const reduced = useReducedMotionConfig();
  const group = React.useId();
  const hours =
    cycle === 12
      ? Array.from({ length: 12 }, (_, i) => i + 1)
      : Array.from({ length: 24 }, (_, i) => i);
  const minutes = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => i * minuteStep);
  const currentHour = parts.hour === null ? null : shownHour(parts.hour);

  const column = (
    name: string,
    items: (number | string)[],
    current: number | string | null,
    pick: (item: number | string) => void,
  ) => (
    <div
      role="listbox"
      aria-label={name}
      className="relative flex max-h-56 flex-col gap-0.5 overflow-y-auto overscroll-contain px-0.5 [scrollbar-width:none]"
    >
      {items.map((item) => {
        const selected = item === current;
        return (
          <button
            key={item}
            type="button"
            role="option"
            aria-selected={selected}
            ref={(element) => {
              // Centre the current item once, when the list opens, without scrolling the page.
              const list = element?.parentElement;
              if (!selected || !element || !list || list.dataset.scrolled) return;
              list.dataset.scrolled = "";
              list.scrollTop = element.offsetTop - list.clientHeight / 2 + element.offsetHeight / 2;
            }}
            onClick={() => pick(item)}
            className={cn(
              "relative h-8 w-11 shrink-0 cursor-pointer rounded-md font-mono text-sm tabular-nums outline-none",
              "transition-colors duration-(--duration-fast) focus-visible:ring-2 focus-visible:ring-ring",
              selected ? "text-primary-foreground" : "text-foreground/80 hover:bg-accent",
            )}
          >
            {selected && (
              <motion.span
                layoutId={`${group}-${name}`}
                layout={!reduced}
                transition={spring.snappy}
                className="absolute inset-0 rounded-md bg-primary"
              />
            )}
            <span className="relative">{typeof item === "number" ? pad(item) : item}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="flex gap-1">
      {column("Hours", hours, currentHour, (item) => {
        const hour = cycle === 12 ? to24(item as number, period) : (item as number);
        onPick({ hour, minute: parts.minute ?? 0 });
      })}
      {column("Minutes", minutes, parts.minute, (item) =>
        onPick({
          hour: parts.hour ?? (cycle === 12 ? to24(12, period) : 0),
          minute: item as number,
        }),
      )}
      {cycle === 12 &&
        column("AM or PM", ["AM", "PM"], period, (item) => {
          const next = item as "AM" | "PM";
          onPick(
            { ...parts, hour: parts.hour === null ? null : to24(shownHour(parts.hour), next) },
            next,
          );
        })}
    </div>
  );
}

export { TimePicker, type TimePickerProps };
