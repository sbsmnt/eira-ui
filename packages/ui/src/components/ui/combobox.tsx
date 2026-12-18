"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { useVirtualRows } from "@/components/ui/virtual-list";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A text input that filters a list of options as you type. Pick one with the mouse, or with
 * the arrow keys and Enter.
 *
 *   <Field>
 *     <FieldLabel>Framework</FieldLabel>
 *     <Combobox options={frameworks} value={value} onValueChange={setValue} />
 *   </Field>
 *
 * Long lists stay fast: past a hundred matches, only the options in view are drawn.
 */

type ComboboxOption = {
  value: string;
  label: string;
  /** A second line under the label. Also searched. */
  description?: string;
  disabled?: boolean;
};

type ComboboxProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "size" | "children"
> & {
  options: ComboboxOption[];
  /** The chosen option's value, or null for none. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Shown when nothing matches what was typed. */
  emptyText?: React.ReactNode;
  /** Decides whether an option matches the typed text. Defaults to a case- and accent-insensitive search of label and description. */
  filter?: (option: ComboboxOption, query: string) => boolean;
  size?: "sm" | "md" | "lg";
  /** Classes for the outer wrapper. */
  wrapperClassName?: string;
};

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }
  };
}

const normalise = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

// Each option's searchable text, worked out once: with thousands, it's the slow part of a search.
const searchText = new WeakMap<ComboboxOption, string>();
function textOf(option: ComboboxOption) {
  let text = searchText.get(option);
  if (text === undefined) {
    text = normalise(`${option.label} ${option.description ?? ""}`);
    searchText.set(option, text);
  }
  return text;
}

/** A search of label and description that ignores case and accents. */
const comboboxFilter = (option: ComboboxOption, query: string) =>
  textOf(option).includes(normalise(query.trim()));

/** More matches than this, and only the options in view are drawn. */
const VIRTUAL_FROM = 100;

/** What a virtual row needs on its element, on top of an option's own props. */
type RowProps = {
  ref: React.Ref<HTMLDivElement>;
  "data-index": number;
  "aria-posinset": number;
  "aria-setsize": number;
};

/** The options in view out of a long list, with blank space standing in for the rest. */
function VirtualOptions({
  options,
  active,
  renderOption,
}: {
  options: ComboboxOption[];
  active: string | null;
  renderOption: (option: ComboboxOption, rowProps: RowProps) => React.ReactNode;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  const { rows, before, after, measure, virtualizer } = useVirtualRows({
    count: options.length,
    getScrollElement: () =>
      root.current?.closest<HTMLElement>("[data-slot=combobox-scroll]") ?? null,
    estimateSize: (index) => (options[index]?.description ? 50 : 32),
    getItemKey: (index) => options[index]?.value ?? index,
    // The list's own padding.
    scrollMargin: 4,
  });

  // The active option may not be drawn yet, so scroll by its position rather than its element.
  const activeIndex = active === null ? -1 : options.findIndex((option) => option.value === active);
  React.useEffect(() => {
    if (activeIndex >= 0) virtualizer.scrollToIndex(activeIndex, { align: "auto" });
  }, [activeIndex, virtualizer]);

  return (
    <div ref={root} role="presentation" style={{ paddingTop: before, paddingBottom: after }}>
      {rows.map((row) => {
        const option = options[row.index];
        return (
          option &&
          renderOption(option, {
            ref: measure,
            "data-index": row.index,
            "aria-posinset": row.index + 1,
            "aria-setsize": options.length,
          })
        );
      })}
    </div>
  );
}

type ComboboxListProps = {
  id: string;
  /** The options to list, already filtered. */
  options: ComboboxOption[];
  /** The option the keyboard or pointer is on. */
  active: string | null;
  onActiveChange: (value: string | null) => void;
  isSelected: (value: string) => boolean;
  isDisabled?: (option: ComboboxOption) => boolean;
  onChoose: (value: string) => void;
  emptyText?: React.ReactNode;
  /** Whether several options can be chosen at once. */
  multiple?: boolean;
  /** Draws an option's label, for example with the matching letters marked. */
  renderLabel?: (option: ComboboxOption) => React.ReactNode;
};

const comboboxOptionId = (listId: string, value: string) => `${listId}-${value}`;

/** The list inside the popover, on its own for other inputs that pick from options. */
function ComboboxList({
  id,
  options,
  active,
  onActiveChange,
  isSelected,
  isDisabled = (option) => option.disabled ?? false,
  onChoose,
  emptyText = "No results.",
  multiple,
  renderLabel = (option) => option.label,
}: ComboboxListProps) {
  const layoutId = React.useId();

  // Keep the active option in view while moving with the keyboard.
  React.useEffect(() => {
    if (!active) return;
    document.getElementById(comboboxOptionId(id, active))?.scrollIntoView({ block: "nearest" });
  }, [active, id]);

  const renderOption = (option: ComboboxOption, rowProps?: RowProps) => {
    const off = isDisabled(option);
    const isActive = option.value === active;
    const chosen = isSelected(option.value);
    return (
      // biome-ignore lint/a11y/useKeyWithClickEvents: the input handles the keyboard for the whole list
      <div
        key={option.value}
        {...rowProps}
        id={comboboxOptionId(id, option.value)}
        role="option"
        // Focus stays in the input, which points here with aria-activedescendant.
        tabIndex={-1}
        aria-selected={chosen}
        aria-disabled={off || undefined}
        data-active={isActive || undefined}
        onMouseDown={(event) => event.preventDefault()}
        onMouseMove={() => {
          if (!off && !isActive) onActiveChange(option.value);
        }}
        onClick={() => {
          if (!off) onChoose(option.value);
        }}
        className={cn(
          "relative flex cursor-pointer items-start gap-2 rounded-md py-1.5 pr-8 pl-2 text-sm select-none",
          "aria-disabled:pointer-events-none aria-disabled:opacity-50",
        )}
      >
        {isActive && (
          <motion.span
            layoutId="combobox-highlight"
            aria-hidden="true"
            transition={spring.snappy}
            className="absolute inset-0 rounded-md bg-accent"
          />
        )}
        <span className="relative grid gap-0.5">
          <span>{renderLabel(option)}</span>
          {option.description && (
            <span className="text-xs text-muted-foreground">{option.description}</span>
          )}
        </span>
        {chosen && (
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="absolute top-2 right-2 size-4 text-primary"
          >
            <motion.path
              d="M3.5 8.5 6.5 11.5 12.5 4.5"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
            />
          </svg>
        )}
      </div>
    );
  };

  return (
    <div
      role="listbox"
      id={id}
      aria-multiselectable={multiple || undefined}
      onMouseLeave={() => onActiveChange(null)}
    >
      <LayoutGroup id={layoutId}>
        {options.length > VIRTUAL_FROM ? (
          <VirtualOptions options={options} active={active} renderOption={renderOption} />
        ) : (
          options.map((option) => renderOption(option))
        )}
      </LayoutGroup>
      {options.length === 0 && (
        <p className="px-2 py-6 text-center text-sm text-muted-foreground">{emptyText}</p>
      )}
    </div>
  );
}

const sizes = {
  sm: "h-8 pl-2.5 pr-14 text-sm",
  md: "h-10 pl-3 pr-16 text-sm",
  lg: "h-12 pl-4 pr-18 text-base rounded-lg",
} as const;

function Combobox({
  options,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  emptyText = "No results.",
  filter = comboboxFilter,
  size = "md",
  className,
  wrapperClassName,
  placeholder,
  onKeyDown,
  onBlur,
  ...props
}: ComboboxProps) {
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeOnInvalid<HTMLDivElement>(invalid);

  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp === undefined ? uncontrolled : valueProp;
  const selected = options.find((option) => option.value === value) ?? null;

  const [open, setOpen] = React.useState(false);
  // While typing, the input shows the query; otherwise it shows the chosen option's label.
  const [query, setQuery] = React.useState<string | null>(null);
  const [active, setActive] = React.useState<string | null>(null);

  const listId = React.useId();
  const anchorRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const matches = React.useMemo(
    () => (query ? options.filter((option) => filter(option, query)) : options),
    [options, query, filter],
  );
  const enabled = matches.filter((option) => !option.disabled);
  const optionId = (optionValue: string) => comboboxOptionId(listId, optionValue);

  function choose(next: string | null) {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
    setQuery(null);
    setOpen(false);
  }

  function openList() {
    if (controlProps.disabled || controlProps.readOnly) return;
    setOpen(true);
    setActive((current) =>
      current && enabled.some((o) => o.value === current)
        ? current
        : (selected?.value ?? enabled[0]?.value ?? null),
    );
  }

  function move(offset: number) {
    if (!open) return openList();
    if (enabled.length === 0) return;
    const index = enabled.findIndex((option) => option.value === active);
    const next =
      index === -1
        ? offset > 0
          ? 0
          : enabled.length - 1
        : (index + offset + enabled.length) % enabled.length;
    setActive(enabled[next]?.value ?? null);
  }

  return (
    <Popover
      open={open}
      // Radix closes it on Escape or a click outside; the typed text goes with it.
      onOpenChange={(next) => {
        if (next) return openList();
        setOpen(false);
        setQuery(null);
      }}
    >
      <PopoverAnchor asChild>
        <div
          ref={mergeRefs(anchorRef, shake)}
          data-slot="combobox"
          className={cn("relative w-full", wrapperClassName)}
        >
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            autoComplete="off"
            spellCheck={false}
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={open && active ? optionId(active) : undefined}
            placeholder={placeholder}
            value={query ?? selected?.label ?? ""}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              const first = options.find(
                (option) => !option.disabled && filter(option, event.target.value),
              );
              setActive(first?.value ?? null);
            }}
            onClick={openList}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (event.defaultPrevented) return;
              if (event.key === "ArrowDown") {
                event.preventDefault();
                move(1);
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                move(-1);
              } else if (event.key === "Enter" && open) {
                event.preventDefault();
                if (active) choose(active);
              } else if (event.key === "Escape") {
                if (open) {
                  event.preventDefault();
                  setOpen(false);
                  setQuery(null);
                } else if (query !== null) {
                  setQuery(null);
                }
              } else if (event.key === "Home" && open) {
                event.preventDefault();
                setActive(enabled[0]?.value ?? null);
              } else if (event.key === "End" && open) {
                event.preventDefault();
                setActive(enabled[enabled.length - 1]?.value ?? null);
              }
            }}
            onBlur={(event) => {
              onBlur?.(event);
              // An empty field means "no choice"; anything else that wasn't picked is dropped.
              if (query === "") choose(null);
              else setQuery(null);
              setOpen(false);
            }}
            className={cn(
              "peer w-full min-w-0 rounded-md border border-input bg-surface text-surface-foreground shadow-xs",
              "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
              "transition-[border-color,box-shadow,background-color] duration-(--duration-fast) ease-(--ease-smooth)",
              "hover:border-ring/60 aria-expanded:border-ring aria-expanded:ring-3 aria-expanded:ring-ring/25",
              "outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25",
              "aria-invalid:border-destructive aria-invalid:hover:border-destructive aria-invalid:focus-visible:ring-destructive/20",
              "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 disabled:shadow-none",
              sizes[size],
              className,
            )}
            {...controlProps}
          />
          <div className="absolute inset-y-0 right-1.5 flex items-center gap-0.5 text-muted-foreground">
            <AnimatePresence initial={false}>
              {selected && !controlProps.disabled && !controlProps.readOnly && (
                <motion.button
                  type="button"
                  tabIndex={-1}
                  aria-label="Clear"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={spring.snappy}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    choose(null);
                    inputRef.current?.focus();
                  }}
                  className="grid size-6 cursor-pointer place-items-center rounded-full hover:bg-accent hover:text-accent-foreground"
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
            <button
              type="button"
              tabIndex={-1}
              aria-label={open ? "Hide options" : "Show options"}
              disabled={controlProps.disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                if (open) setOpen(false);
                else openList();
                inputRef.current?.focus();
              }}
              className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none"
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
                  "size-4 [transition:rotate_var(--duration-slow)_var(--ease-spring)]",
                  open && "rotate-180",
                )}
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
          </div>
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        // Keep focus in the input: the list is driven from there.
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        // Dragging the list's scrollbar shouldn't take focus from the input and close it.
        onMouseDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (anchorRef.current?.contains(event.target as Node)) event.preventDefault();
        }}
        className="w-(--radix-popover-trigger-width) min-w-48 p-0"
      >
        <div data-slot="combobox-scroll" className="max-h-72 overflow-y-auto p-1">
          <ComboboxList
            id={listId}
            options={matches}
            active={active}
            onActiveChange={setActive}
            isSelected={(optionValue) => optionValue === value}
            onChoose={choose}
            emptyText={emptyText}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

export {
  Combobox,
  ComboboxList,
  type ComboboxListProps,
  type ComboboxOption,
  type ComboboxProps,
  comboboxFilter,
  comboboxOptionId,
};
