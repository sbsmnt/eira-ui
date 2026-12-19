"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  paginationRange,
} from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useTableSort,
} from "@/components/ui/table";
import { useVirtualRows } from "@/components/ui/virtual-list";
import { duration, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A table of records with search, sorting, row selection, column visibility and pages, built
 * from Table, Checkbox, Input, Dropdown Menu and Pagination.
 *
 *   const columns: DataTableColumn<Invoice>[] = [
 *     { id: "number", header: "Invoice", sortable: true },
 *     { id: "customer", header: "Customer", sortable: true },
 *     { id: "status", header: "Status", cell: (row) => <Badge>{row.status}</Badge> },
 *     { id: "amount", header: "Amount", align: "right", sortable: true, cell: (row) => money(row.amount) },
 *   ];
 *
 *   <DataTable
 *     data={invoices}
 *     columns={columns}
 *     getRowId={(row) => row.id}
 *     selectable
 *     selectionActions={(rows, clear) => <Button onClick={() => archive(rows).then(clear)}>Archive</Button>}
 *   />
 *
 * Search matches any visible column's text. Sorting glides rows to their new places, rows
 * that stop matching fade out, and paging slides the rows in from the side you're heading.
 * Ticking rows raises a bar with the count and your actions. Pass `filter` for filters of
 * your own, such as a status picker in `toolbar`. Keep it the same function between renders with
 * `useCallback`, because a new one goes back to the first page.
 *
 * Search reads `value`, so give dates one that's text. Ticked rows stay ticked when a filter hides
 * them. On a phone the table scrolls sideways; hide what matters least with a column's
 * `className`, like "max-sm:hidden".
 *
 * For thousands of rows, give it a `maxHeight` in place of pages: the rows scroll under a
 * fixed header, and only the ones in view are drawn. Columns then share the width evenly, so
 * they don't jump about while scrolling; give one a width with its `className`, like "w-28".
 */

type Align = "left" | "center" | "right";

type DataTableColumn<T> = {
  /** Unique id. Also the row key read for sorting and search when there's no `value`. */
  id: string;
  header: React.ReactNode;
  /** The value used to sort and search; defaults to `row[id]`. */
  value?: (row: T) => unknown;
  /** What the cell shows; defaults to the value as text. */
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
  /** Include in search. Defaults to true. */
  searchable?: boolean;
  /** Can be turned off from the Columns menu. Defaults to true. */
  hideable?: boolean;
  /** Start hidden. */
  defaultHidden?: boolean;
  align?: Align;
  /** Name in the Columns menu, when the header isn't plain text. */
  label?: string;
  className?: string;
};

type RowId = string | number;

type DataTableProps<T> = Omit<React.ComponentProps<"div">, "children"> & {
  data: readonly T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => RowId;
  /** Show the search field. Defaults to true. */
  search?: boolean;
  searchPlaceholder?: string;
  /**
   * Your own filter, applied before search, e.g. from a status picker in `toolbar`. Wrap it in
   * `useCallback`: a new function goes back to the first page.
   */
  filter?: (row: T) => boolean;
  /** Extra controls beside the search field. */
  toolbar?: React.ReactNode;
  /** Rows per page. 0 shows every row on one page. Defaults to 10. */
  pageSize?: number;
  /**
   * Scroll every row in a box this tall instead of splitting them into pages, drawing only
   * the rows in view. A number is in pixels.
   */
  maxHeight?: number | string;
  /** Add a checkbox column. */
  selectable?: boolean;
  /** Actions for the ticked rows, shown in a bar that rises while any are ticked. */
  selectionActions?: (rows: T[], clear: () => void) => React.ReactNode;
  onSelectionChange?: (ids: RowId[]) => void;
  /** Shown when there are no rows, or none match. Replaces both built-in messages. */
  empty?: React.ReactNode;
  /** The table's accessible name. */
  label?: string;
  /** What a row is called, for counts ("3 invoices selected"). Defaults to "row"/"rows". */
  noun?: [singular: string, plural: string];
};

const readKey = (row: unknown, key: string) => (row as Record<string, unknown>)[key];

const alignClass: Record<Align, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right tabular-nums",
};

function DataTable<T>({
  data,
  columns,
  getRowId,
  search = true,
  searchPlaceholder = "Search…",
  filter,
  toolbar,
  pageSize: pageSizeProp = 10,
  maxHeight,
  selectable = false,
  selectionActions,
  onSelectionChange,
  empty,
  label,
  noun = ["row", "rows"],
  className,
  ...props
}: DataTableProps<T>) {
  const reduced = useReducedMotionConfig();
  const virtual = maxHeight !== undefined;
  const pageSize = virtual ? 0 : pageSizeProp;
  const box = React.useRef<HTMLDivElement>(null);
  const [query, setQuery] = React.useState("");
  const [hidden, setHidden] = React.useState(
    () => new Set(columns.filter((column) => column.defaultHidden).map((column) => column.id)),
  );
  const [page, setPage] = React.useState(1);
  // Which way the last page change went, so new rows slide in from that side.
  const [direction, setDirection] = React.useState(0);
  const [selected, setSelected] = React.useState<Set<RowId>>(() => new Set());

  const visibleColumns = columns.filter((column) => !hidden.has(column.id));
  const cellValue = React.useCallback(
    (row: T, id: string) => {
      const column = columns.find((c) => c.id === id);
      return column?.value ? column.value(row) : readKey(row, id);
    },
    [columns],
  );

  const filtered = React.useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const searched = columns.filter(
      (column) => column.searchable !== false && !hidden.has(column.id),
    );
    return data.filter((row) => {
      if (filter && !filter(row)) return false;
      if (!needle) return true;
      return searched.some((column) =>
        String(cellValue(row, column.id) ?? "")
          .toLocaleLowerCase()
          .includes(needle),
      );
    });
  }, [data, filter, query, columns, hidden, cellValue]);

  const { rows: sorted, sort, sortProps } = useTableSort<T, string>(filtered, null, cellValue);

  const pageCount = pageSize > 0 ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1;
  const currentPage = Math.min(page, pageCount);
  const start = pageSize > 0 ? (currentPage - 1) * pageSize : 0;
  const pageRows = pageSize > 0 ? sorted.slice(start, start + pageSize) : sorted;

  // A new search or filter starts again from the first page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset when the matching rows change
  React.useEffect(() => {
    setPage(1);
    setDirection(0);
  }, [query, filter]);

  // So does a scrolling table, and when it's sorted too.
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll back when the order changes
  React.useEffect(() => {
    const scroller = virtual && box.current?.querySelector("[data-slot=table-wrapper]");
    if (scroller) scroller.scrollTop = 0;
  }, [query, filter, sort]);

  const goTo = (next: number) => {
    const target = Math.min(Math.max(next, 1), pageCount);
    setDirection(Math.sign(target - currentPage));
    setPage(target);
  };

  // Forget ticked rows that have left the data altogether.
  const ids = React.useMemo(() => new Set(data.map(getRowId)), [data, getRowId]);
  const selectedRows = data.filter((row) => selected.has(getRowId(row)));
  const selectedCount = selectedRows.length;

  // Updates go through the previous state, so quick clicks in a row all count.
  const updateSelection = (change: (current: Set<RowId>) => Set<RowId>) =>
    setSelected((current) => new Set([...change(current)].filter((id) => ids.has(id))));
  const clear = () => updateSelection(() => new Set());

  // Report changes after they land, not from inside the state update.
  const reported = React.useRef(selected);
  React.useEffect(() => {
    if (reported.current === selected) return;
    reported.current = selected;
    onSelectionChange?.([...selected]);
  }, [selected, onSelectionChange]);

  // The header box acts on every matching row, across pages.
  const matchingIds = sorted.map(getRowId);
  const matchingSelected = matchingIds.filter((id) => selected.has(id)).length;
  const allChecked: boolean | "indeterminate" =
    matchingSelected === 0
      ? false
      : matchingSelected === matchingIds.length
        ? true
        : "indeterminate";

  const toggleAll = (on: boolean) =>
    updateSelection((current) => {
      const next = new Set(current);
      for (const id of matchingIds) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  const toggleRow = (id: RowId, on: boolean) =>
    updateSelection((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const hideable = columns.filter((column) => column.hideable !== false);
  const columnCount = visibleColumns.length + (selectable ? 1 : 0);
  const count = (n: number) => `${n} ${n === 1 ? noun[0] : noun[1]}`;

  const renderCells = (row: T) => {
    const id = getRowId(row);
    return (
      <>
        {selectable && (
          <TableCell className="pl-3">
            <Checkbox
              aria-label={`Select ${String(cellValue(row, visibleColumns[0]?.id ?? "") ?? id)}`}
              checked={selected.has(id)}
              onCheckedChange={(on) => toggleRow(id, on === true)}
            />
          </TableCell>
        )}
        {visibleColumns.map((column) => (
          <TableCell
            key={column.id}
            className={cn(column.align && alignClass[column.align], column.className)}
          >
            {column.cell ? column.cell(row) : String(cellValue(row, column.id) ?? "")}
          </TableCell>
        ))}
      </>
    );
  };

  return (
    <div data-slot="data-table" className={cn("relative grid gap-3", className)} {...props}>
      {(search || toolbar || hideable.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {search && (
            <Input
              type="search"
              size="sm"
              aria-label={searchPlaceholder.replace(/…$/, "")}
              placeholder={searchPlaceholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              startIcon={<SearchIcon />}
              wrapperClassName="w-full sm:w-64"
            />
          )}
          {toolbar}
          {hideable.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="ml-auto">
                  <ColumnsIcon /> Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-44">
                <DropdownMenuLabel>Show columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {hideable.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={!hidden.has(column.id)}
                    // Keep at least one column on screen.
                    disabled={!hidden.has(column.id) && visibleColumns.length === 1}
                    onSelect={(event) => event.preventDefault()}
                    onCheckedChange={(on) =>
                      setHidden((current) => {
                        const next = new Set(current);
                        if (on) next.delete(column.id);
                        else next.add(column.id);
                        return next;
                      })
                    }
                  >
                    {column.label ??
                      (typeof column.header === "string" ? column.header : column.id)}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      <div
        ref={box}
        className="overflow-hidden rounded-lg border"
        style={virtual ? ({ "--table-max-height": cssSize(maxHeight) } as object) : undefined}
      >
        <Table
          aria-label={label}
          // The header row counts too.
          aria-rowcount={virtual ? sorted.length + 1 : undefined}
          animateRows={!virtual}
          wrapperClassName={cn(
            virtual && "max-h-(--table-max-height) overflow-y-auto overscroll-contain",
          )}
          className={cn(virtual && "table-fixed [&_td]:overflow-hidden [&_td]:text-ellipsis")}
          style={virtual ? { minWidth: `${visibleColumns.length * 7}rem` } : undefined}
        >
          <TableHeader
            className={cn(
              virtual &&
                "sticky top-0 z-10 bg-surface shadow-[inset_0_-1px_0_var(--color-border)] [&_tr]:border-0",
            )}
          >
            <TableRow>
              {selectable && (
                <TableHead className={cn("pl-3", virtual && "w-10!")}>
                  <Checkbox
                    aria-label={`Select all ${count(matchingIds.length)}`}
                    checked={allChecked}
                    disabled={matchingIds.length === 0}
                    onCheckedChange={(on) => toggleAll(on === true)}
                  />
                </TableHead>
              )}
              {visibleColumns.map((column) => (
                <TableHead
                  key={column.id}
                  align={column.align === "right" ? "right" : undefined}
                  className={cn(column.align && alignClass[column.align], column.className)}
                  {...(column.sortable ? sortProps(column.id) : {})}
                >
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {virtual && (
              <VirtualRows
                rows={sorted}
                getRowId={getRowId}
                isSelected={(id) => selected.has(id)}
                columnCount={columnCount}
              >
                {renderCells}
              </VirtualRows>
            )}
            <AnimatePresence initial={false} mode="popLayout" custom={direction}>
              {(virtual ? [] : pageRows).map((row) => {
                const id = getRowId(row);
                return (
                  <TableRow
                    key={`${currentPage}-${id}`}
                    selected={selected.has(id)}
                    custom={direction}
                    initial={reduced ? false : "enter"}
                    animate="center"
                    exit="exit"
                    variants={reduced ? undefined : rowVariants}
                  >
                    {renderCells(row)}
                  </TableRow>
                );
              })}
            </AnimatePresence>
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={columnCount} className="h-32 text-center text-muted-foreground">
                  {empty ??
                    (query ? (
                      <>
                        No {noun[1]} match “<span className="text-foreground">{query}</span>”.
                      </>
                    ) : (
                      `No ${noun[1]} yet.`
                    ))}
                </td>
              </tr>
            )}
          </TableBody>
        </Table>
      </div>

      {(pageSize > 0 || selectable) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <p aria-live="polite" className="tabular-nums">
            {selectable && selectedCount > 0
              ? `${selectedCount} of ${count(data.length)} selected`
              : sorted.length === 0
                ? count(0)
                : pageSize > 0 && sorted.length > pageSize
                  ? `${start + 1}–${start + pageRows.length} of ${sorted.length}`
                  : count(sorted.length)}
          </p>
          {pageSize > 0 && pageCount > 1 && (
            <Pagination className="justify-end" aria-label="Table pages">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    disabled={currentPage === 1}
                    onClick={() => goTo(currentPage - 1)}
                  />
                </PaginationItem>
                {paginationRange({ page: currentPage, pageCount, siblings: 0 }).map((item) =>
                  typeof item === "number" ? (
                    <PaginationItem key={item}>
                      <PaginationLink isActive={item === currentPage} onClick={() => goTo(item)}>
                        {item}
                      </PaginationLink>
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={item}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ),
                )}
                <PaginationItem>
                  <PaginationNext
                    disabled={currentPage === pageCount}
                    onClick={() => goTo(currentPage + 1)}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </div>
      )}

      <AnimatePresence>
        {selectable && selectionActions && selectedCount > 0 && (
          <motion.div
            key="selection"
            role="toolbar"
            aria-label="Selected rows"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            transition={spring.snappy}
            className="sticky bottom-4 z-10 mx-auto flex w-fit max-w-full items-center gap-2 rounded-xl border bg-surface py-1.5 pr-1.5 pl-3 text-sm shadow-lg"
          >
            <span className="font-medium whitespace-nowrap tabular-nums">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={selectedCount}
                  className="inline-block"
                  initial={reduced ? false : { y: -8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 8, opacity: 0 }}
                  transition={spring.snappy}
                >
                  {selectedCount}
                </motion.span>
              </AnimatePresence>{" "}
              selected
            </span>
            <span aria-hidden="true" className="h-5 w-px bg-border" />
            {selectionActions(selectedRows, clear)}
            <Button variant="ghost" size="sm" onClick={clear}>
              Clear
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const cssSize = (size: number | string) => (typeof size === "number" ? `${size}px` : size);

/**
 * The rows in view out of a long table, with blank rows standing in for the rest. Its own
 * component, so scrolling redraws only these rows and not the whole table.
 */
function VirtualRows<T>({
  rows: data,
  getRowId,
  isSelected,
  columnCount,
  children,
}: {
  rows: T[];
  getRowId: (row: T) => RowId;
  isSelected: (id: RowId) => boolean;
  columnCount: number;
  children: (row: T) => React.ReactNode;
}) {
  const top = React.useRef<HTMLTableRowElement>(null);
  const { rows, before, after, measure } = useVirtualRows({
    count: data.length,
    getScrollElement: () => top.current?.closest<HTMLElement>("[data-slot=table-wrapper]") ?? null,
    estimateSize: 45,
    overscan: 8,
    getItemKey: (index) => {
      const row = data[index];
      return row === undefined ? index : getRowId(row);
    },
    // The header.
    scrollMargin: 40,
  });
  return (
    <>
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a blank row, which nothing can focus */}
      <tr ref={top} aria-hidden="true" style={{ height: before }}>
        <td colSpan={columnCount} className="p-0" />
      </tr>
      {rows.map(({ index, key }) => {
        const row = data[index];
        if (row === undefined) return null;
        const selected = isSelected(getRowId(row));
        return (
          <TableRow
            key={key}
            ref={measure}
            data-index={index}
            aria-rowindex={index + 2}
            selected={selected}
          >
            {children(row)}
          </TableRow>
        );
      })}
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a blank row, which nothing can focus */}
      <tr aria-hidden="true" style={{ height: after }}>
        <td colSpan={columnCount} className="p-0" />
      </tr>
    </>
  );
}

const rowVariants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -24,
    transition: { duration: duration.fast },
  }),
};

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className="size-4"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function ColumnsIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16M15 4v16" />
    </svg>
  );
}

export { DataTable, type DataTableColumn, type DataTableProps };
