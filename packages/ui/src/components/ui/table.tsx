"use client";

import { motion } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A data table, from plain table parts, with optional sorting and row selection.
 *
 *   const { rows, sortProps } = useTableSort(people, { key: "name" });
 *   <Table>
 *     <TableHeader>
 *       <TableRow>
 *         <TableHead {...sortProps("name")}>Name</TableHead>
 *         <TableHead {...sortProps("role")}>Role</TableHead>
 *       </TableRow>
 *     </TableHeader>
 *     <TableBody>
 *       {rows.map((person) => (
 *         <TableRow key={person.id}>
 *           <TableCell>{person.name}</TableCell>
 *           <TableCell>{person.role}</TableCell>
 *         </TableRow>
 *       ))}
 *     </TableBody>
 *   </Table>
 *
 * Sorting a column glides the rows to their new places and turns the column's arrow. Body
 * rows are Motion elements, so wrapping them in AnimatePresence animates rows coming and
 * going too. useRowSelection keeps track of ticked rows, including the header's "all" box.
 */

type TableProps = React.ComponentProps<"table"> & {
  /** Classes for the scrolling wrapper around the table. */
  wrapperClassName?: string;
  /** Glide body rows to their new places when their order changes. */
  animateRows?: boolean;
};

const AnimateRowsContext = React.createContext(true);
const SectionContext = React.createContext<"head" | "body" | "foot">("body");

function Table({ className, wrapperClassName, animateRows = true, ...props }: TableProps) {
  return (
    <AnimateRowsContext.Provider value={animateRows}>
      <div
        data-slot="table-wrapper"
        className={cn("relative w-full overflow-x-auto", wrapperClassName)}
      >
        <table
          data-slot="table"
          className={cn("w-full caption-bottom border-collapse text-sm", className)}
          {...props}
        />
      </div>
    </AnimateRowsContext.Provider>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <SectionContext.Provider value="head">
      <thead data-slot="table-header" className={cn("[&_tr]:border-b", className)} {...props} />
    </SectionContext.Provider>
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <SectionContext.Provider value="body">
      <tbody
        data-slot="table-body"
        className={cn("[&_tr:last-child]:border-0", className)}
        {...props}
      />
    </SectionContext.Provider>
  );
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <SectionContext.Provider value="foot">
      <tfoot
        data-slot="table-footer"
        className={cn("border-t bg-muted/50 font-medium [&>tr]:last:border-b-0", className)}
        {...props}
      />
    </SectionContext.Provider>
  );
}

type TableRowProps = React.ComponentProps<typeof motion.tr> & {
  /** Highlights the row, e.g. when its checkbox is ticked. */
  selected?: boolean;
};

function TableRow({ className, selected, ...props }: TableRowProps) {
  const animate = React.useContext(AnimateRowsContext);
  const section = React.useContext(SectionContext);
  return (
    <motion.tr
      data-slot="table-row"
      data-state={selected ? "selected" : undefined}
      aria-selected={selected}
      layout={animate && section === "body" ? "position" : undefined}
      transition={spring.smooth}
      className={cn(
        "border-b transition-colors duration-(--duration-fast) ease-(--ease-smooth)",
        section === "body" && "hover:bg-muted/50 data-[state=selected]:bg-accent/60",
        className,
      )}
      {...props}
    />
  );
}

type SortDirection = "asc" | "desc";

type TableHeadProps = React.ComponentProps<"th"> & {
  /** Makes the column sortable: its current direction, or false when sorted by another. */
  sort?: SortDirection | false;
  /** Runs when the column's sort button is pressed. */
  onSort?: () => void;
};

function SortArrow({ sort }: { sort: SortDirection | false }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-4 items-center justify-center transition-opacity duration-(--duration-fast)",
        sort
          ? "opacity-100"
          : "opacity-0 group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60",
      )}
    >
      <motion.svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-3.5"
        initial={false}
        animate={{ rotate: sort === "desc" ? 180 : 0 }}
        transition={spring.snappy}
      >
        <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
      </motion.svg>
    </span>
  );
}

function TableHead({ className, sort, onSort, children, ...props }: TableHeadProps) {
  const sortable = sort !== undefined;
  return (
    <th
      data-slot="table-head"
      aria-sort={
        sort === "asc"
          ? "ascending"
          : sort === "desc"
            ? "descending"
            : sortable
              ? "none"
              : undefined
      }
      className={cn(
        "h-10 px-3 text-left align-middle font-medium whitespace-nowrap text-muted-foreground",
        "[&:has([role=checkbox])]:w-px [&:has([role=checkbox])]:pr-0",
        sortable && "px-1.5",
        className,
      )}
      {...props}
    >
      {sortable ? (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            "group/sort inline-flex h-8 cursor-pointer items-center gap-1 rounded-md px-1.5 outline-none",
            "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
            sort && "text-foreground",
            "[th[align=right]_&]:flex-row-reverse",
          )}
        >
          {children}
          <SortArrow sort={sort} />
        </button>
      ) : (
        children
      )}
    </th>
  );
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-3 align-middle whitespace-nowrap [&:has([role=checkbox])]:w-px [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

type SortState<K extends string> = { key: K; direction: SortDirection } | null;

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** Compares two non-empty values: dates and numbers by size, anything else as text. */
function compareValues(a: unknown, b: unknown) {
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  return collator.compare(String(a), String(b));
}

const isEmpty = (value: unknown) => value == null || value === "";

/** Reads `row[key]`; kept outside the hook so it stays the same between renders. */
const readKey = (row: unknown, key: string) => (row as Record<string, unknown>)[key];

/**
 * Sorts rows by a column. Pressing a column sorts it ascending, then descending, then back
 * to the original order. Strings compare naturally ("Item 2" before "Item 10"), and
 * empty values go last. Pass `getValue` to sort by something other than `row[key]`.
 */
function useTableSort<T, K extends string = Extract<keyof T, string>>(
  rows: readonly T[],
  initial: SortState<NoInfer<K>> = null,
  getValue: (row: T, key: NoInfer<K>) => unknown = readKey,
) {
  const [sort, setSort] = React.useState<SortState<K>>(initial);

  const sorted = React.useMemo(() => {
    if (!sort) return [...rows];
    const factor = sort.direction === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = getValue(a, sort.key);
      const y = getValue(b, sort.key);
      // Empty values go last whichever way the column is sorted.
      if (isEmpty(x) || isEmpty(y)) return Number(isEmpty(x)) - Number(isEmpty(y));
      return compareValues(x, y) * factor;
    });
  }, [rows, sort, getValue]);

  const toggle = (key: K) =>
    setSort((current) =>
      current?.key !== key
        ? { key, direction: "asc" }
        : current.direction === "asc"
          ? { key, direction: "desc" }
          : null,
    );

  return {
    rows: sorted,
    sort,
    setSort,
    /** Spread onto a TableHead: `<TableHead {...sortProps("name")}>`. */
    sortProps: (key: K) => ({
      sort: sort?.key === key ? sort.direction : (false as const),
      onSort: () => toggle(key),
    }),
  };
}

/**
 * Tracks which rows are ticked, by id. `allChecked` suits the header's checkbox: true,
 * false, or "indeterminate" when only some are ticked.
 */
function useRowSelection<Id extends string | number>(ids: readonly Id[], initial: Id[] = []) {
  const [selected, setSelected] = React.useState(() => new Set<Id>(initial));
  // Forget rows that are no longer in the table.
  const visible = ids.filter((id) => selected.has(id));
  const count = visible.length;

  return {
    selected: new Set(visible),
    count,
    isSelected: (id: Id) => selected.has(id),
    toggle: (id: Id, on?: boolean) =>
      setSelected((current) => {
        const next = new Set(current);
        if (on ?? !next.has(id)) next.add(id);
        else next.delete(id);
        return next;
      }),
    toggleAll: (on?: boolean) => setSelected(new Set((on ?? count < ids.length) ? ids : [])),
    clear: () => setSelected(new Set()),
    allChecked: (count === 0 ? false : count === ids.length ? true : "indeterminate") as
      | boolean
      | "indeterminate",
  };
}

export {
  type SortDirection,
  type SortState,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  type TableHeadProps,
  type TableProps,
  TableRow,
  type TableRowProps,
  useRowSelection,
  useTableSort,
};
