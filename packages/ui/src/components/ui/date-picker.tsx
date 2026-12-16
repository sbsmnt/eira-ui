"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { Calendar, type CalendarProps, type DateRange } from "@/components/ui/calendar";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A button that opens a Calendar in a popover. DatePicker picks one day; DateRangePicker picks
 * a start and an end.
 *
 *   <Field>
 *     <FieldLabel>Due date</FieldLabel>
 *     <DatePicker value={due} onValueChange={setDue} clearable />
 *   </Field>
 *
 *   <DateRangePicker value={stay} onValueChange={setStay} calendarProps={{ minDate: today }} />
 *
 * Choosing a day (or a range's end) closes the popover and returns focus to the button. With a
 * `name`, the value goes into forms as yyyy-mm-dd (a range as two inputs, name-from and
 * name-to). It takes its id, label, description and invalid state from a surrounding Field.
 */

type CalendarOptions = Omit<
  CalendarProps,
  "mode" | "selected" | "defaultSelected" | "onSelect" | "locale"
>;

type PickerBaseProps = Omit<
  React.ComponentProps<"button">,
  "value" | "defaultValue" | "onChange" | "children"
> & {
  placeholder?: string;
  /** A BCP 47 tag for the calendar and the button's text. Defaults to "en-US". */
  locale?: string;
  /** How the chosen date reads on the button. */
  formatOptions?: Intl.DateTimeFormatOptions;
  /** Show a button that clears the value. */
  clearable?: boolean;
  /** Form field name. */
  name?: string;
  /** Props for the Calendar inside, e.g. minDate or disabled days. */
  calendarProps?: CalendarOptions;
  size?: "sm" | "md" | "lg";
  /** Classes for the wrapper around the button. */
  wrapperClassName?: string;
};

const toISO = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const sizes = {
  sm: "h-8 px-2.5 text-sm",
  md: "h-10 px-3 text-sm",
  lg: "h-12 px-4 text-base rounded-lg",
} as const;

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-slow) ease-(--ease-spring) group-hover/picker:-rotate-6 group-data-[state=open]/picker:-rotate-6"
    >
      <path d="M8 2v4M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
    </svg>
  );
}

/** The trigger, clear button and popover shared by both pickers. */
function PickerShell({
  label,
  hasValue,
  onClear,
  open,
  onOpenChange,
  placeholder,
  clearable,
  size = "md",
  className,
  wrapperClassName,
  hiddenInputs,
  children,
  ...props
}: Omit<PickerBaseProps, "locale" | "formatOptions" | "name" | "calendarProps"> & {
  label: string | null;
  hasValue: boolean;
  onClear: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hiddenInputs: React.ReactNode;
  children: React.ReactNode;
}) {
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeOnInvalid<HTMLDivElement>(invalid);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const showClear = clearable && hasValue && !controlProps.disabled;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor asChild>
        <div
          ref={shake}
          data-slot="date-picker"
          className={cn("relative w-full", wrapperClassName)}
        >
          <PopoverTrigger asChild>
            <button
              ref={trigger}
              type="button"
              data-slot="date-picker-trigger"
              aria-haspopup="dialog"
              className={cn(
                "group/picker flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border border-input bg-surface text-left text-surface-foreground shadow-xs",
                "transition-[border-color,box-shadow,background-color] duration-(--duration-fast) ease-(--ease-smooth)",
                "hover:border-ring/60 data-[state=open]:border-ring data-[state=open]:ring-3 data-[state=open]:ring-ring/25",
                "outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25",
                "aria-invalid:border-destructive aria-invalid:hover:border-destructive aria-invalid:focus-visible:ring-destructive/20",
                "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 disabled:shadow-none",
                sizes[size],
                showClear && "pr-9",
                className,
              )}
              {...controlProps}
            >
              <CalendarIcon />
              <span className={cn("min-w-0 flex-1 truncate", !label && "text-muted-foreground")}>
                {label ?? placeholder}
              </span>
            </button>
          </PopoverTrigger>
          <AnimatePresence initial={false}>
            {showClear && (
              <motion.button
                type="button"
                aria-label="Clear date"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={spring.snappy}
                onClick={() => {
                  onClear();
                  trigger.current?.focus();
                }}
                className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  className="size-3.5"
                >
                  <path d="M4.5 4.5l7 7m0-7-7 7" />
                </svg>
              </motion.button>
            )}
          </AnimatePresence>
          {hiddenInputs}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        aria-label="Choose a date"
        className="w-auto p-0"
        // Focus the chosen day (or today's) rather than the first button in the popover.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const content = event.currentTarget as HTMLElement | null;
          requestAnimationFrame(() =>
            content?.querySelector<HTMLButtonElement>('[data-day][tabindex="0"]')?.focus(),
          );
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

type DatePickerProps = PickerBaseProps & {
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (date: Date | null) => void;
};

function DatePicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  placeholder = "Pick a date",
  locale = "en-US",
  formatOptions = { dateStyle: "medium" },
  name,
  calendarProps,
  ...props
}: DatePickerProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp === undefined ? uncontrolled : valueProp;
  const [open, setOpen] = React.useState(false);
  const format = new Intl.DateTimeFormat(locale, formatOptions);

  const change = (next: Date | null) => {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };

  return (
    <PickerShell
      {...props}
      placeholder={placeholder}
      label={value ? format.format(value) : null}
      hasValue={!!value}
      onClear={() => change(null)}
      open={open}
      onOpenChange={setOpen}
      hiddenInputs={name && <input type="hidden" name={name} value={value ? toISO(value) : ""} />}
    >
      <Calendar
        {...calendarProps}
        locale={locale}
        selected={value}
        onSelect={(date) => {
          change(date);
          setOpen(false);
        }}
      />
    </PickerShell>
  );
}

type DateRangePickerProps = PickerBaseProps & {
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (range: DateRange) => void;
};

function DateRangePicker({
  value: valueProp,
  defaultValue = {},
  onValueChange,
  placeholder = "Pick dates",
  locale = "en-US",
  formatOptions = { month: "short", day: "numeric", year: "numeric" },
  name,
  calendarProps,
  ...props
}: DateRangePickerProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const [open, setOpen] = React.useState(false);
  const format = new Intl.DateTimeFormat(locale, formatOptions);

  const change = (next: DateRange) => {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };

  const label = value.from
    ? value.to
      ? format.formatRange(value.from, value.to)
      : `${format.format(value.from)} – …`
    : null;

  return (
    <PickerShell
      {...props}
      placeholder={placeholder}
      label={label}
      hasValue={!!value.from}
      onClear={() => change({})}
      open={open}
      onOpenChange={setOpen}
      hiddenInputs={
        name && (
          <>
            <input
              type="hidden"
              name={`${name}-from`}
              value={value.from ? toISO(value.from) : ""}
            />
            <input type="hidden" name={`${name}-to`} value={value.to ? toISO(value.to) : ""} />
          </>
        )
      }
    >
      <Calendar
        {...calendarProps}
        mode="range"
        locale={locale}
        selected={value}
        onSelect={(range) => {
          change(range);
          if (range.from && range.to) setOpen(false);
        }}
      />
    </PickerShell>
  );
}

export {
  DatePicker,
  type DatePickerProps,
  type DateRange,
  DateRangePicker,
  type DateRangePickerProps,
};
