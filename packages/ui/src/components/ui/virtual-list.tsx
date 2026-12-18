"use client";

import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A scrolling list that stays fast with tens of thousands of rows, because only the ones in
 * view are in the page.
 *
 *   <VirtualList
 *     label="People"
 *     items={people}
 *     getItemKey={(person) => person.id}
 *     estimateSize={56}
 *     className="h-96"
 *   >
 *     {(person) => <PersonRow person={person} />}
 *   </VirtualList>
 *
 * Give it a height. Rows can be any height, even different ones: each is measured as it
 * appears, and `estimateSize` only needs to be close. `onEndReached` loads more as the end
 * comes near, `scrollLabel` shows where you are while scrolling, and `handleRef` scrolls to a
 * row from code. Screen readers hear each row's place in the whole list, and a row keeps
 * focus when it's scrolled away.
 *
 * Rows that aren't in view can't be found with the browser's own search, so offer a search
 * field for long lists. To use the same idea in markup of your own, such as a table, see
 * useVirtualRows.
 */

type VirtualRowsOptions = {
  /** How many rows there are in all. */
  count: number;
  /** The element that scrolls. Called after mounting. */
  getScrollElement: () => Element | null;
  /** A row's likely height in pixels, used until it has been measured. Default 44. */
  estimateSize?: number | ((index: number) => number);
  /** Rows kept ready above and below the ones in view. Default 6. */
  overscan?: number;
  getItemKey?: (index: number) => string | number;
  /** Space between rows, in pixels. */
  gap?: number;
  /** Height of whatever sits above the rows inside the scrolling element, in pixels. */
  scrollMargin?: number;
  /** A row to keep in the page wherever the list is scrolled, such as the focused one. */
  keep?: number | null;
};

/**
 * Works out which rows to draw. Put `measure` and `data-index` on each row. For rows in the
 * normal flow, fill the rest with blank space `before` and `after` them.
 */
function useVirtualRows({
  count,
  getScrollElement,
  estimateSize = 44,
  overscan = 6,
  getItemKey,
  gap = 0,
  scrollMargin = 0,
  keep = null,
}: VirtualRowsOptions) {
  const virtualizer = useVirtualizer<Element, HTMLElement>({
    count,
    getScrollElement,
    estimateSize: (index) =>
      typeof estimateSize === "function" ? estimateSize(index) : estimateSize,
    overscan,
    gap,
    scrollMargin,
    ...(getItemKey && { getItemKey }),
    // Draws a first screenful on the server, before anything can be measured.
    initialRect: { width: 0, height: 480 },
    useFlushSync: false,
    rangeExtractor: (range) => {
      const rows = defaultRangeExtractor(range);
      if (keep === null || keep >= count || rows.includes(keep)) return rows;
      return [...rows, keep].sort((a, b) => a - b);
    },
  });
  const rows = virtualizer.getVirtualItems();
  const total = virtualizer.getTotalSize();
  const first = rows[0];
  const last = rows.at(-1);
  return {
    rows,
    total,
    before: first ? first.start - scrollMargin : 0,
    after: last ? Math.max(0, total - (last.end - scrollMargin)) : 0,
    measure: virtualizer.measureElement,
    virtualizer,
  };
}

type VirtualListHandle = {
  scrollToIndex: (
    index: number,
    options?: { align?: "start" | "center" | "end" | "auto"; behavior?: "auto" | "smooth" },
  ) => void;
};

type VirtualListProps<T> = Omit<React.ComponentProps<"div">, "children"> & {
  items: readonly T[];
  /** Draws one row. */
  children: (item: T, index: number) => React.ReactNode;
  /** The list's accessible name. */
  label: string;
  /** A key that stays with an item when the list changes. Defaults to its position. */
  getItemKey?: (item: T, index: number) => string | number;
  /** A row's likely height in pixels. Rows are measured, so it only needs to be close. */
  estimateSize?: number | ((index: number) => number);
  /** Rows kept ready above and below the ones in view. Default 6. */
  overscan?: number;
  /** Space between rows, in pixels. */
  gap?: number;
  /** Called when the end comes near, once for each length of the list. */
  onEndReached?: () => void;
  /** How many rows from the end counts as near. Default 10. */
  endThreshold?: number;
  /** Shown after the last row, such as a spinner while more loads. */
  footer?: React.ReactNode;
  /** Shown when there are no items. */
  empty?: React.ReactNode;
  /** A short text for the top row, such as its first letter, shown while scrolling. */
  scrollLabel?: (item: T) => React.ReactNode;
  /** Scrolls to a row from code. */
  handleRef?: React.Ref<VirtualListHandle>;
};

function VirtualList<T>({
  items,
  children,
  label,
  getItemKey,
  estimateSize,
  overscan,
  gap,
  onEndReached,
  endThreshold = 10,
  footer,
  empty = "Nothing here yet.",
  scrollLabel,
  handleRef,
  className,
  ref,
  onFocus,
  onBlur,
  ...props
}: VirtualListProps<T>) {
  const reduced = useReducedMotionConfig();
  const scroller = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => scroller.current as HTMLDivElement, []);
  const [focused, setFocused] = React.useState<number | null>(null);

  const { rows, total, measure, virtualizer } = useVirtualRows({
    count: items.length,
    getScrollElement: () => scroller.current,
    estimateSize,
    overscan,
    gap,
    keep: focused,
    getItemKey: (index) => {
      const item = items[index];
      return getItemKey && item !== undefined ? getItemKey(item, index) : index;
    },
  });

  React.useImperativeHandle(
    handleRef,
    () => ({ scrollToIndex: (index, options) => virtualizer.scrollToIndex(index, options) }),
    [virtualizer],
  );

  const bottom = virtualizer.range?.endIndex ?? -1;
  const reachedFor = React.useRef(-1);
  React.useEffect(() => {
    if (!onEndReached || items.length === 0 || bottom < 0) return;
    if (bottom < items.length - 1 - endThreshold || reachedFor.current === items.length) return;
    reachedFor.current = items.length;
    onEndReached();
  }, [bottom, items.length, endThreshold, onEndReached]);

  const topItem = items[virtualizer.range?.startIndex ?? 0];
  const height = virtualizer.scrollRect?.height ?? 0;
  const room = Math.max(1, total - height);
  const position = Math.min(1, Math.max(0, (virtualizer.scrollOffset ?? 0) / room));

  return (
    <div data-slot="virtual-list" className={cn("relative h-96 overflow-hidden", className)}>
      {/* biome-ignore lint/a11y/useSemanticElements: a <section> would be no different, and this is a scroll box */}
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: lets the keyboard scroll it
        tabIndex={0}
        onFocus={(event) => {
          onFocus?.(event);
          const row = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
          setFocused(row ? Number(row.dataset.index) : null);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
        }}
        // The rows are moved about as they're measured; the browser's own anchoring would fight it.
        className="size-full overflow-y-auto overscroll-contain rounded-[inherit] outline-none [overflow-anchor:none] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        {...props}
      >
        {items.length === 0 ? (
          <div className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">
            {empty}
          </div>
        ) : (
          // biome-ignore lint/a11y/useSemanticElements: positioned rows, so list styles don't apply
          <div role="list" aria-label={label} className="relative w-full" style={{ height: total }}>
            {rows.map((row) => {
              const item = items[row.index];
              if (item === undefined) return null;
              return (
                // biome-ignore lint/a11y/useSemanticElements: see the list above
                <div
                  key={row.key}
                  ref={measure}
                  role="listitem"
                  data-index={row.index}
                  aria-posinset={row.index + 1}
                  aria-setsize={items.length}
                  className="absolute top-0 left-0 w-full"
                  style={{ transform: `translateY(${row.start}px)` }}
                >
                  {children(item, row.index)}
                </div>
              );
            })}
          </div>
        )}
        {footer}
      </div>
      <AnimatePresence>
        {scrollLabel && virtualizer.isScrolling && topItem !== undefined && (
          // Follows the scrollbar: at the top of the box at the start, at the bottom at the end.
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-3 right-4 w-0"
            key="label"
          >
            <div className="absolute right-0" style={{ top: `${position * 100}%` }}>
              <motion.div
                className="min-w-8 rounded-full bg-foreground px-2.5 py-1 text-center text-sm font-semibold whitespace-nowrap text-background shadow-md"
                style={{ y: `${-position * 100}%` }}
                initial={reduced ? { opacity: 0 } : { opacity: 0, x: 12, scale: 0.8 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { delay: 0.4, duration: 0.2 } }}
                transition={spring.snappy}
              >
                {scrollLabel(topItem)}
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export {
  useVirtualRows,
  VirtualList,
  type VirtualListHandle,
  type VirtualListProps,
  type VirtualRowsOptions,
};
