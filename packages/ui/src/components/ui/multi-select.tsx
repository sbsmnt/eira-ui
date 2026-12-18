"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import {
  ComboboxList,
  type ComboboxOption,
  comboboxFilter,
  comboboxOptionId,
} from "@/components/ui/combobox";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A searchable list to pick several options from. Each choice becomes a chip in the field.
 *
 *   <Field>
 *     <FieldLabel>Reviewers</FieldLabel>
 *     <MultiSelect options={people} value={reviewers} onValueChange={setReviewers} />
 *   </Field>
 *
 * The list stays open while you pick. Type to filter, move with the arrow keys and press Enter
 * to add or remove an option. Backspace in the empty field first highlights the last chip, then
 * removes it. `max` limits how many can be chosen, and `maxVisible` folds the rest into a
 * "+3" chip while the list is closed. With `name`, each value is submitted with the form.
 *
 * To let people make up their own entries, use Tag Input instead.
 */

type MultiSelectProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "size" | "children" | "max"
> & {
  options: ComboboxOption[];
  /** The chosen options' values, in the order they were picked. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The most that can be chosen. */
  max?: number;
  /** Chips to show while the list is closed. The rest are counted in one last chip. */
  maxVisible?: number;
  /** Shown when nothing matches what was typed. */
  emptyText?: React.ReactNode;
  /** Decides whether an option matches the typed text. Defaults to a case- and accent-insensitive search. */
  filter?: (option: ComboboxOption, query: string) => boolean;
  /** Classes for the box around the chips and the text field. */
  wrapperClassName?: string;
};

const chipMotion = {
  layout: true,
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.6, transition: { duration: duration.fast, ease: ease.smooth } },
  transition: spring.snappy,
} as const;

const iconProps = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function MultiSelect({
  options,
  value: valueProp,
  defaultValue = [],
  onValueChange,
  max = Number.POSITIVE_INFINITY,
  maxVisible = Number.POSITIVE_INFINITY,
  emptyText = "No results.",
  filter = comboboxFilter,
  name,
  placeholder,
  className,
  wrapperClassName,
  ref,
  onKeyDown,
  onBlur,
  ...props
}: MultiSelectProps) {
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeOnInvalid<HTMLDivElement>(invalid);
  const { disabled, readOnly } = controlProps;
  const locked = disabled || readOnly;

  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const chosen = new Set(value);
  const full = value.length >= max;

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState<string | null>(null);
  // The last chip, highlighted by a first Backspace and removed by a second.
  const [armed, setArmed] = React.useState(false);

  const listId = React.useId();
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current as HTMLInputElement, []);

  const labels = React.useMemo(
    () => new Map(options.map((option) => [option.value, option.label])),
    [options],
  );
  const labelOf = (item: string) => labels.get(item) ?? item;

  const matches = React.useMemo(
    () => (query.trim() ? options.filter((option) => filter(option, query)) : options),
    [options, query, filter],
  );
  // Once it's full, only what's chosen can be changed.
  const isDisabled = (option: ComboboxOption) =>
    !!option.disabled || (full && !chosen.has(option.value));
  const enabled = matches.filter((option) => !isDisabled(option));

  function commit(next: string[]) {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
    setArmed(false);
  }

  function toggle(item: string) {
    if (chosen.has(item)) commit(value.filter((other) => other !== item));
    else if (!full) commit([...value, item]);
    setQuery("");
    setActive(item);
  }

  function remove(item: string) {
    commit(value.filter((other) => other !== item));
    input.current?.focus();
  }

  function openList() {
    if (locked) return;
    setOpen(true);
    setActive((current) =>
      current && enabled.some((option) => option.value === current)
        ? current
        : (enabled[0]?.value ?? null),
    );
  }

  function close() {
    setOpen(false);
    setQuery("");
  }

  function move(offset: number) {
    if (!open) return openList();
    if (enabled.length === 0) return;
    const index = enabled.findIndex((option) => option.value === active);
    const next = index === -1 ? (offset > 0 ? 0 : -1) : index + offset;
    setActive(enabled[(next + enabled.length) % enabled.length]?.value ?? null);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if ((event.key === "Home" || event.key === "End") && open && !query) {
      event.preventDefault();
      setActive(enabled.at(event.key === "Home" ? 0 : -1)?.value ?? null);
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      const option = enabled.find((item) => item.value === active);
      if (option) toggle(option.value);
    } else if (event.key === "Escape" && (open || armed)) {
      event.preventDefault();
      setArmed(false);
      close();
    } else if (event.key === "Backspace" && query === "" && value.length > 0 && !locked) {
      event.preventDefault();
      if (armed) commit(value.slice(0, -1));
      else setArmed(true);
    }
  }

  const folded = open || armed ? 0 : Math.max(0, value.length - maxVisible);
  const visible = folded ? value.slice(0, maxVisible) : value;

  return (
    <Popover open={open} onOpenChange={(next) => (next ? openList() : close())}>
      <PopoverAnchor asChild>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: a click on the box focuses the field inside, which is focusable itself */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: as above; keyboard users reach the field directly */}
        <div
          ref={shake}
          data-slot="multi-select"
          data-disabled={disabled || undefined}
          // Keeps focus in the field when the box or a chip is pressed.
          onMouseDown={(event) => {
            if (event.target !== input.current) event.preventDefault();
          }}
          onClick={(event) => {
            if (locked || (event.target as HTMLElement).closest("button")) return;
            input.current?.focus();
            openList();
          }}
          className={cn(
            "relative flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-md border border-input bg-surface py-1.5 pr-16 pl-2 text-sm text-surface-foreground shadow-xs",
            "transition-[border-color,box-shadow] duration-(--duration-fast) ease-(--ease-smooth) hover:border-ring/60",
            "has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/25",
            "has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:ring-destructive/20",
            "data-disabled:cursor-not-allowed data-disabled:bg-muted data-disabled:opacity-60",
            wrapperClassName,
          )}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((item, index) => (
              <motion.span
                key={`chip-${item}`}
                {...chipMotion}
                data-slot="multi-select-chip"
                data-armed={armed && index === value.length - 1 ? "" : undefined}
                className={cn(
                  "inline-flex h-6 max-w-full items-center gap-1 rounded-sm bg-secondary pr-0.5 pl-2 text-xs font-medium text-secondary-foreground",
                  "transition-[background-color,box-shadow] duration-(--duration-fast)",
                  "data-armed:bg-destructive/15 data-armed:text-destructive data-armed:ring-1 data-armed:ring-destructive/40",
                  locked && "pr-2",
                )}
              >
                <span className="truncate">{labelOf(item)}</span>
                {!locked && (
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={`Remove ${labelOf(item)}`}
                    onClick={() => remove(item)}
                    className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-xs text-current/60 outline-none hover:bg-foreground/10 hover:text-current"
                  >
                    <svg aria-hidden="true" {...iconProps} className="size-3">
                      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                    </svg>
                  </button>
                )}
              </motion.span>
            ))}
            {folded > 0 && (
              <motion.span
                key="folded"
                {...chipMotion}
                data-slot="multi-select-folded"
                title={value.slice(maxVisible).map(labelOf).join(", ")}
                className="inline-flex h-6 items-center rounded-sm bg-muted px-2 text-xs font-medium text-muted-foreground tabular-nums"
              >
                +{folded}
              </motion.span>
            )}
          </AnimatePresence>
          <input
            ref={input}
            type="text"
            role="combobox"
            autoComplete="off"
            spellCheck={false}
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={open && active ? comboboxOptionId(listId, active) : undefined}
            placeholder={value.length === 0 ? placeholder : undefined}
            value={query}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              setArmed(false);
              setOpen(true);
              setActive(
                options.find((option) => !isDisabled(option) && filter(option, next))?.value ??
                  null,
              );
            }}
            onKeyDown={handleKeyDown}
            onBlur={(event) => {
              onBlur?.(event);
              setArmed(false);
              close();
            }}
            className={cn(
              "h-6 flex-1 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
              // Takes no line of its own until there's something to type for.
              open || value.length === 0 ? "min-w-16 px-1" : "w-1 min-w-1",
              className,
            )}
            {...controlProps}
          />
          {/* The chips are buttons out of the tab order, so say what's chosen here too. */}
          <span role="status" className="sr-only">
            {value.length > 0 && `${value.length} selected: ${value.map(labelOf).join(", ")}`}
          </span>
          <span className="absolute top-1.5 right-1.5 flex items-center gap-0.5 text-muted-foreground">
            <AnimatePresence initial={false}>
              {value.length > 0 && !locked && (
                <motion.button
                  type="button"
                  aria-label="Clear all"
                  tabIndex={-1}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={spring.snappy}
                  onClick={() => {
                    commit([]);
                    input.current?.focus();
                  }}
                  className="grid size-6 cursor-pointer place-items-center rounded-full hover:bg-accent hover:text-accent-foreground"
                >
                  <svg aria-hidden="true" {...iconProps} className="size-3.5">
                    <path d="M4.5 4.5l7 7m0-7-7 7" />
                  </svg>
                </motion.button>
              )}
            </AnimatePresence>
            <button
              type="button"
              tabIndex={-1}
              aria-label={open ? "Hide options" : "Show options"}
              disabled={disabled}
              onClick={() => {
                input.current?.focus();
                if (open) close();
                else openList();
              }}
              className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none"
            >
              <svg
                aria-hidden="true"
                {...iconProps}
                className={cn(
                  "size-4 [transition:rotate_var(--duration-slow)_var(--ease-spring)]",
                  open && "rotate-180",
                )}
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
          </span>
          {name &&
            value.map((item) => (
              <input key={item} type="hidden" name={name} value={item} disabled={disabled} />
            ))}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        // Focus stays in the field: the list is driven from there.
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          const box = input.current?.closest("[data-slot=multi-select]");
          if (box?.contains(event.target as Node)) event.preventDefault();
        }}
        className="w-(--radix-popover-trigger-width) min-w-48 p-0"
      >
        {/* The options scroll in here, so the note about the limit stays in view. */}
        <div data-slot="combobox-scroll" className="max-h-72 overflow-y-auto p-1">
          <ComboboxList
            id={listId}
            options={matches}
            active={active}
            onActiveChange={setActive}
            isSelected={(item) => chosen.has(item)}
            isDisabled={isDisabled}
            onChoose={toggle}
            emptyText={emptyText}
            multiple
          />
        </div>
        {full && (
          <p className="border-t px-3 py-2 text-xs text-muted-foreground">
            That's the most you can pick: {max}.
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}

export { type ComboboxOption as MultiSelectOption, MultiSelect, type MultiSelectProps };
