"use client";

import { Reorder, useDragControls, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A list people put in their own order, by dragging a handle or from the keyboard.
 *
 *   <SortableList
 *     items={tasks}
 *     onReorder={setTasks}
 *     getKey={(task) => task.id}
 *     getLabel={(task) => task.title}
 *   >
 *     {(task) => <span>{task.title}</span>}
 *   </SortableList>
 *
 * Drag a row by its handle and the others slide out of its way. From the keyboard, focus a
 * handle and press Space to pick the row up, the arrow keys to move it, Space again to drop
 * it, or Escape to put it back. Each step is announced to screen readers.
 *
 * `items` must keep the same object for each row between renders: they're matched by identity
 * while dragging, and by `getKey` for React.
 */

type SortableListProps<T> = Omit<React.HTMLAttributes<HTMLUListElement>, "children"> & {
  items: T[];
  onReorder: (items: T[]) => void;
  getKey: (item: T) => React.Key;
  /** Names the row in the handle's label and in announcements. */
  getLabel: (item: T) => string;
  children: (item: T, index: number) => React.ReactNode;
  /** "y" for a column (default), "x" for a row. */
  axis?: "x" | "y";
  /** Fires once a row is dropped, with the new order. */
  onReorderEnd?: (items: T[]) => void;
  disabled?: boolean;
};

function SortableList<T>({
  items,
  onReorder,
  getKey,
  getLabel,
  children,
  axis = "y",
  onReorderEnd,
  disabled,
  className,
  ...props
}: SortableListProps<T>) {
  const [lifted, setLifted] = React.useState<React.Key | null>(null);
  const [message, setMessage] = React.useState("");
  const before = React.useRef<T[]>(items);
  const handles = React.useRef(new Map<React.Key, HTMLButtonElement>());
  const latest = React.useRef(items);
  latest.current = items;
  const hint = React.useId();

  const position = (key: React.Key, list = latest.current) =>
    `position ${list.findIndex((item) => getKey(item) === key) + 1} of ${list.length}`;

  // Moving a row moves its element, which can drop focus; put it back on the handle.
  React.useLayoutEffect(() => {
    if (lifted === null) return;
    const handle = handles.current.get(lifted);
    if (handle && document.activeElement !== handle) handle.focus();
  });

  const drop = (key: React.Key, label: string) => {
    setLifted(null);
    setMessage(`${label} dropped, ${position(key)}.`);
    onReorderEnd?.(latest.current);
  };

  const onKeyDown = (event: React.KeyboardEvent, item: T) => {
    const key = getKey(item);
    const label = getLabel(item);
    const back = axis === "y" ? "ArrowUp" : "ArrowLeft";
    const forward = axis === "y" ? "ArrowDown" : "ArrowRight";

    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (lifted === key) drop(key, label);
      else {
        before.current = latest.current;
        setLifted(key);
        setMessage(
          `${label} picked up, ${position(key)}. Use the arrow keys to move it, Space to drop it, Escape to cancel.`,
        );
      }
      return;
    }
    if (lifted !== key) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onReorder(before.current);
      setLifted(null);
      setMessage(`Cancelled. ${label} is back at ${position(key, before.current)}.`);
      return;
    }
    const step =
      event.key === back
        ? -1
        : event.key === forward
          ? 1
          : event.key === "Home"
            ? -Infinity
            : event.key === "End"
              ? Infinity
              : 0;
    if (!step) return;
    event.preventDefault();
    const list = [...latest.current];
    const from = list.findIndex((other) => getKey(other) === key);
    const to = Math.max(0, Math.min(list.length - 1, from + step));
    if (to === from) return;
    list.splice(to, 0, ...list.splice(from, 1));
    onReorder(list);
    setMessage(`${label} moved, ${position(key, list)}.`);
  };

  return (
    <>
      <Reorder.Group
        as="ul"
        axis={axis}
        values={items}
        onReorder={onReorder}
        data-slot="sortable-list"
        className={cn("flex gap-2", axis === "y" ? "flex-col" : "flex-row flex-wrap", className)}
        {...(props as object)}
      >
        {items.map((item, index) => {
          const key = getKey(item);
          return (
            <SortableRow
              key={key}
              item={item}
              label={getLabel(item)}
              lifted={lifted === key}
              disabled={disabled}
              hint={hint}
              handleRef={(element) => {
                if (element) handles.current.set(key, element);
                else handles.current.delete(key);
              }}
              onKeyDown={(event) => onKeyDown(event, item)}
              onBlur={() => {
                if (lifted !== key) return;
                // A move can blur the handle for a moment; only a real move away drops the row.
                requestAnimationFrame(() => {
                  if (document.activeElement !== handles.current.get(key))
                    drop(key, getLabel(item));
                });
              }}
              onDragEnd={() => onReorderEnd?.(latest.current)}
            >
              {children(item, index)}
            </SortableRow>
          );
        })}
      </Reorder.Group>
      <span id={hint} hidden>
        Press Space to pick up, the arrow keys to move, Space to drop.
      </span>
      <span role="status" aria-live="assertive" className="sr-only">
        {message}
      </span>
    </>
  );
}

function SortableRow<T>({
  item,
  label,
  lifted,
  disabled,
  hint,
  handleRef,
  onKeyDown,
  onBlur,
  onDragEnd,
  children,
}: {
  item: T;
  label: string;
  lifted: boolean;
  disabled?: boolean;
  hint: string;
  handleRef: (element: HTMLButtonElement | null) => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
  onBlur: () => void;
  onDragEnd: () => void;
  children: React.ReactNode;
}) {
  const controls = useDragControls();
  const reduced = useReducedMotionConfig();
  const [dragging, setDragging] = React.useState(false);
  const raised = lifted || dragging;

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => {
        setDragging(false);
        onDragEnd();
      }}
      data-slot="sortable-item"
      data-lifted={raised || undefined}
      layout="position"
      transition={reduced ? { duration: 0 } : spring.snappy}
      animate={{ scale: raised && !reduced ? 1.02 : 1 }}
      className={cn(
        "relative flex items-center gap-2 rounded-lg border bg-surface p-2 pr-3 text-sm text-surface-foreground shadow-xs",
        "transition-[box-shadow,border-color] duration-(--duration-fast)",
        raised && "z-10 border-ring/60 shadow-lg",
      )}
    >
      <button
        ref={handleRef}
        type="button"
        disabled={disabled}
        aria-label={`Move ${label}`}
        aria-describedby={hint}
        aria-pressed={lifted}
        data-slot="sortable-handle"
        onPointerDown={(event) => {
          if (disabled) return;
          event.preventDefault();
          controls.start(event);
        }}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        className={cn(
          "flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground",
          "outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/40",
          "disabled:cursor-not-allowed disabled:opacity-50",
          lifted && "bg-accent text-accent-foreground",
          dragging && "cursor-grabbing",
        )}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="currentColor">
          {[6, 12, 18].map((y) => (
            <React.Fragment key={y}>
              <circle cx="9" cy={y} r="1.5" />
              <circle cx="15" cy={y} r="1.5" />
            </React.Fragment>
          ))}
        </svg>
      </button>
      <div className="min-w-0 flex-1">{children}</div>
    </Reorder.Item>
  );
}

export type { SortableListProps };
export { SortableList };
