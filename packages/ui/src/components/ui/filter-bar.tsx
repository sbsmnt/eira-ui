"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Filters as chips, such as "Status is Active" or "Price > 50", for the list or table they sit
 * above.
 *
 *   <FilterBar
 *     fields={[
 *       { id: "status", label: "Status", type: "select", options: [{ value: "active", label: "Active" }] },
 *       { id: "price", label: "Price", type: "number", unit: "€" },
 *       { id: "name", label: "Name", type: "text" },
 *     ]}
 *     value={filters}
 *     onValueChange={setFilters}
 *   />
 *   const shown = rows.filter((row) => matchesFilters(row, filters, fields));
 *
 * "Filter" opens a searchable list of fields; picking one adds its chip and opens its value
 * straight away. Each chip's operator ("is", "is not", ">"…) and value can be changed in
 * place, and a chip left without a value goes away when its editor closes. Choices of a select
 * field can be several at once, read as "is any of". `matchesFilters` applies the filters to
 * a record by its keys, so the chips and the results always agree.
 */

type FilterOption = { value: string; label: string; icon?: React.ReactNode };

type FilterField = { id: string; label: string; icon?: React.ReactNode } & (
  | { type: "select"; options: FilterOption[] }
  | { type: "number"; unit?: string }
  | { type: "text" }
);

type FilterOperator = "is" | "is-not" | "contains" | "not-contains" | "eq" | "gt" | "lt";

type Filter = {
  /** Tells chips of the same field apart. */
  id: string;
  /** The field's id. */
  field: string;
  operator: FilterOperator;
  /** The chosen options of a select field, a number, or text. Null or empty until chosen. */
  value: string[] | number | string | null;
};

const operators: Record<FilterField["type"], { value: FilterOperator; label: string }[]> = {
  select: [
    { value: "is", label: "is" },
    { value: "is-not", label: "is not" },
  ],
  text: [
    { value: "contains", label: "contains" },
    { value: "not-contains", label: "does not contain" },
  ],
  number: [
    { value: "eq", label: "=" },
    { value: "gt", label: ">" },
    { value: "lt", label: "<" },
  ],
};

function isEmpty(filter: Filter) {
  const { value } = filter;
  return value === null || value === "" || (Array.isArray(value) && value.length === 0);
}

/**
 * Whether a record passes every filter, reading each filter's field from the record's key of
 * the same id. Filters without a value are ignored. A select filter matches when the record's
 * value, or any of its values when it's an array, is among those chosen.
 */
function matchesFilters(
  record: Record<string, unknown>,
  filters: Filter[],
  fields?: FilterField[],
) {
  return filters.every((filter) => {
    if (isEmpty(filter)) return true;
    const raw = record[filter.field];
    const type = fields?.find((field) => field.id === filter.field)?.type;
    switch (filter.operator) {
      case "is":
      case "is-not": {
        const chosen = Array.isArray(filter.value) ? filter.value : [String(filter.value)];
        const has = (Array.isArray(raw) ? raw : [raw]).some((item) =>
          chosen.includes(String(item)),
        );
        return filter.operator === "is" ? has : !has;
      }
      case "contains":
      case "not-contains": {
        const has = String(raw ?? "")
          .toLocaleLowerCase()
          .includes(String(filter.value).toLocaleLowerCase());
        return filter.operator === "contains" ? has : !has;
      }
      default: {
        if (type && type !== "number") return true;
        const number = Number(raw);
        const target = Number(filter.value);
        if (filter.operator === "gt") return number > target;
        if (filter.operator === "lt") return number < target;
        return number === target;
      }
    }
  });
}

type FilterBarProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  fields: FilterField[];
  value?: Filter[];
  defaultValue?: Filter[];
  onValueChange?: (filters: Filter[]) => void;
  /** Names the bar for screen readers. Default "Filters". */
  label?: string;
  /** The add button's text. Default "Filter". */
  addLabel?: string;
  locale?: string;
};

function Check({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

let nextId = 0;

function FilterBar({
  fields,
  value: valueProp,
  defaultValue,
  onValueChange,
  label = "Filters",
  addLabel = "Filter",
  locale,
  className,
  ...props
}: FilterBarProps) {
  const reduced = useReducedMotionConfig();
  const [uncontrolled, setUncontrolled] = React.useState<Filter[]>(defaultValue ?? []);
  const filters = valueProp ?? uncontrolled;
  const latest = React.useRef(filters);
  latest.current = filters;
  const [adding, setAdding] = React.useState(false);
  const [editing, setEditing] = React.useState<string | null>(null);
  const addButton = React.useRef<HTMLButtonElement>(null);

  const commit = (next: Filter[]) => {
    latest.current = next;
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };
  const update = (id: string, change: Partial<Filter>) =>
    commit(latest.current.map((filter) => (filter.id === id ? { ...filter, ...change } : filter)));
  const remove = (id: string) => {
    commit(latest.current.filter((filter) => filter.id !== id));
    // Focus would be lost with the chip, so hand it to the add button.
    requestAnimationFrame(() => addButton.current?.focus());
  };

  const add = (field: FilterField) => {
    nextId += 1;
    const filter: Filter = {
      id: `${field.id}-${Date.now().toString(36)}-${nextId}`,
      field: field.id,
      operator: operators[field.type][0]?.value ?? "is",
      value: field.type === "select" ? [] : null,
    };
    commit([...latest.current, filter]);
    setAdding(false);
    setEditing(filter.id);
  };

  const chip = reduced
    ? { initial: false as const, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, scale: 0.85 },
        animate: { opacity: 1, scale: 1, transition: spring.bouncy },
        exit: {
          opacity: 0,
          scale: 0.85,
          transition: { duration: duration.fast, ease: ease.smooth },
        },
      };

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and legend
    <div
      data-slot="filter-bar"
      role="group"
      aria-label={label}
      className={cn("flex flex-wrap items-center gap-2", className)}
      {...props}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {filters.map((filter) => {
          const field = fields.find((candidate) => candidate.id === filter.field);
          if (!field) return null;
          return (
            <motion.div key={filter.id} layout={!reduced} {...chip}>
              <FilterChip
                field={field}
                filter={filter}
                locale={locale}
                editing={editing === filter.id}
                onEditingChange={(open) => {
                  setEditing(open ? filter.id : null);
                  // A chip closed without a value has nothing to filter by.
                  const current = latest.current.find((candidate) => candidate.id === filter.id);
                  if (!open && current && isEmpty(current)) remove(filter.id);
                }}
                onChange={(change) => update(filter.id, change)}
                onRemove={() => remove(filter.id)}
              />
            </motion.div>
          );
        })}

        <motion.div key="add" layout={!reduced ? "position" : false}>
          <Popover open={adding} onOpenChange={setAdding}>
            <PopoverTrigger asChild>
              <button
                ref={addButton}
                type="button"
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border border-dashed px-2.5 text-sm text-muted-foreground outline-none",
                  "transition-colors duration-(--duration-fast) hover:border-solid hover:bg-accent hover:text-accent-foreground",
                  "focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-solid data-[state=open]:text-foreground",
                )}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  className="size-3.5 transition-transform duration-(--duration-base) ease-(--ease-spring) in-data-[state=open]:rotate-45"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                {addLabel}
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-56 p-0">
              <Command>
                <CommandInput placeholder="Filter by…" />
                <CommandList>
                  <CommandEmpty>No fields found.</CommandEmpty>
                  {fields.map((field) => (
                    <CommandItem key={field.id} value={field.label} onSelect={() => add(field)}>
                      {field.icon}
                      {field.label}
                    </CommandItem>
                  ))}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </motion.div>

        {filters.length > 0 && (
          <motion.button
            key="clear"
            type="button"
            layout={!reduced ? "position" : false}
            initial={reduced ? false : { opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: { duration: duration.fast } }}
            onClick={() => {
              commit([]);
              addButton.current?.focus();
            }}
            className="h-8 rounded-md px-2 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

type FilterChipProps = {
  field: FilterField;
  filter: Filter;
  locale?: string;
  editing: boolean;
  onEditingChange: (open: boolean) => void;
  onChange: (change: Partial<Filter>) => void;
  onRemove: () => void;
};

function describe(field: FilterField, filter: Filter, locale?: string) {
  const { value } = filter;
  if (field.type === "select") {
    const chosen = Array.isArray(value) ? value : [];
    if (chosen.length === 0) return "…";
    const first = field.options.find((option) => option.value === chosen[0])?.label ?? chosen[0];
    return chosen.length === 1 ? first : `${first} +${chosen.length - 1}`;
  }
  if (value === null || value === "") return "…";
  if (field.type === "number") {
    const number = new Intl.NumberFormat(locale).format(Number(value));
    return field.unit ? `${number} ${field.unit}` : number;
  }
  return `“${value}”`;
}

function operatorLabel(field: FilterField, filter: Filter) {
  const several = Array.isArray(filter.value) && filter.value.length > 1;
  if (field.type === "select" && several)
    return filter.operator === "is" ? "is any of" : "is none of";
  return operators[field.type].find((operator) => operator.value === filter.operator)?.label ?? "";
}

const segment = cn(
  "inline-flex h-full items-center px-2.5 outline-none transition-colors duration-(--duration-fast)",
  "hover:bg-accent hover:text-accent-foreground focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring",
);

function FilterChip({
  field,
  filter,
  locale,
  editing,
  onEditingChange,
  onChange,
  onRemove,
}: FilterChipProps) {
  const reduced = useReducedMotionConfig();
  const text = describe(field, filter, locale);
  const operator = operatorLabel(field, filter);

  return (
    <div
      data-slot="filter-chip"
      className="inline-flex h-8 items-stretch overflow-hidden rounded-md border bg-surface text-sm shadow-xs"
    >
      <span className="inline-flex items-center gap-1.5 pr-2 pl-2.5 text-muted-foreground [&_svg]:size-3.5">
        {field.icon}
        {field.label}
      </span>

      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(segment, "border-l text-muted-foreground")}
          aria-label={`${field.label}: ${operator}. Change operator`}
        >
          {operator}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup
            value={filter.operator}
            onValueChange={(next) => onChange({ operator: next as FilterOperator })}
          >
            {operators[field.type].map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Popover open={editing} onOpenChange={onEditingChange}>
        <PopoverTrigger
          className={cn(segment, "border-l font-medium")}
          aria-label={`${field.label} ${operator} ${text === "…" ? "nothing yet" : text}. Change value`}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={text}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: spring.snappy }}
              exit={{ opacity: 0, y: -8, transition: { duration: duration.fast } }}
              className="inline-block whitespace-nowrap"
            >
              {text}
            </motion.span>
          </AnimatePresence>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-60 p-0">
          <ValueEditor
            field={field}
            filter={filter}
            onChange={onChange}
            onDone={() => onEditingChange(false)}
          />
        </PopoverContent>
      </Popover>

      <button
        type="button"
        aria-label={`Remove ${field.label} filter`}
        onClick={onRemove}
        className={cn(segment, "border-l px-1.5 text-muted-foreground")}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          className="size-3.5"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

function ValueEditor({
  field,
  filter,
  onChange,
  onDone,
}: {
  field: FilterField;
  filter: Filter;
  onChange: (change: Partial<Filter>) => void;
  onDone: () => void;
}) {
  if (field.type === "select") {
    const chosen = Array.isArray(filter.value) ? filter.value : [];
    return (
      <Command>
        <CommandInput placeholder={`${field.label}…`} />
        <CommandList>
          <CommandEmpty>Nothing found.</CommandEmpty>
          {field.options.map((option) => {
            const selected = chosen.includes(option.value);
            return (
              <CommandItem
                key={option.value}
                value={option.label}
                onSelect={() =>
                  onChange({
                    value: selected
                      ? chosen.filter((value) => value !== option.value)
                      : [...chosen, option.value],
                  })
                }
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-4 shrink-0 place-items-center rounded-[0.3rem] border transition-colors duration-(--duration-fast)",
                    selected ? "border-primary bg-primary text-primary-foreground" : "border-input",
                  )}
                >
                  <motion.span
                    initial={false}
                    animate={{ scale: selected ? 1 : 0, opacity: selected ? 1 : 0 }}
                    transition={spring.bouncy}
                  >
                    <Check className="size-3" />
                  </motion.span>
                </span>
                {option.icon}
                {option.label}
                {selected && <span className="sr-only">, chosen</span>}
              </CommandItem>
            );
          })}
        </CommandList>
      </Command>
    );
  }

  const number = field.type === "number";
  return (
    <form
      className="grid gap-2 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        onDone();
      }}
    >
      <Input
        autoFocus
        size="sm"
        type={number ? "number" : "text"}
        inputMode={number ? "decimal" : undefined}
        aria-label={field.label}
        placeholder={number ? "0" : `${field.label}…`}
        defaultValue={filter.value === null ? "" : String(filter.value)}
        onChange={(event) => {
          const raw = event.currentTarget.value;
          if (!number) onChange({ value: raw });
          else onChange({ value: raw === "" || Number.isNaN(Number(raw)) ? null : Number(raw) });
        }}
      />
      <p className="text-xs text-muted-foreground">Press Enter when done.</p>
    </form>
  );
}

export {
  type Filter,
  FilterBar,
  type FilterBarProps,
  type FilterField,
  type FilterOperator,
  type FilterOption,
  matchesFilters,
};
