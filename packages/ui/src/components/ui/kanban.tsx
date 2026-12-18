"use client";

import { animate, LayoutGroup, motion, useMotionValue, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A board of columns whose cards people drag from one column to another, or move by keyboard.
 *
 *   <Kanban
 *     columns={columns}
 *     onColumnsChange={setColumns}
 *     getKey={(task) => task.id}
 *     getLabel={(task) => task.title}
 *     renderCard={(task) => <TaskCard task={task} />}
 *   />
 *
 * Pick a card up and it follows the pointer, tilted a little, while a gap opens where it will
 * land and the other cards slide aside. Let go and it settles into the gap. From the keyboard,
 * focus a card and press Space to pick it up, the arrow keys to move it (left and right change
 * column), Space to drop it or Escape to put it back. Each step is announced.
 *
 * Cards are buttons, so what `renderCard` draws shouldn't hold other buttons or links.
 * `onCardMove` reports each finished move, for saving it. With `onCardClick`, pressing a card
 * without dragging it opens it, and so does Enter; Space still picks it up.
 */

type KanbanColumn<T> = { id: string; title: string; items: T[] };

type KanbanMove<T> = { item: T; from: string; to: string; index: number };

type KanbanProps<T> = {
  columns: KanbanColumn<T>[];
  onColumnsChange: (columns: KanbanColumn<T>[]) => void;
  getKey: (item: T) => string;
  /** Names the card in announcements. */
  getLabel: (item: T) => string;
  renderCard: (item: T) => React.ReactNode;
  onCardMove?: (move: KanbanMove<T>) => void;
  /** Called when a card is pressed without being dragged, or with Enter, such as to open it. */
  onCardClick?: (item: T) => void;
  className?: string;
  /** Names the board. Default "Board". */
  "aria-label"?: string;
};

type Place = { column: number; index: number };

function locate<T>(columns: KanbanColumn<T>[], key: string, getKey: (item: T) => string) {
  for (let column = 0; column < columns.length; column++) {
    const index = (columns[column]?.items ?? []).findIndex((item) => getKey(item) === key);
    if (index !== -1) return { column, index };
  }
  return null;
}

function moveCard<T>(
  columns: KanbanColumn<T>[],
  key: string,
  to: Place,
  getKey: (item: T) => string,
) {
  const from = locate(columns, key, getKey);
  if (!from) return columns;
  const item = columns[from.column]?.items[from.index] as T;
  const next = columns.map((column) => ({ ...column, items: [...column.items] }));
  next[from.column]?.items.splice(from.index, 1);
  const target = next[to.column];
  if (!target) return columns;
  target.items.splice(Math.max(0, Math.min(target.items.length, to.index)), 0, item);
  return next;
}

type Drag = { key: string; width: number; dropping: boolean };

function Kanban<T>({
  columns,
  onColumnsChange,
  getKey,
  getLabel,
  renderCard,
  onCardMove,
  onCardClick,
  className,
  "aria-label": label = "Board",
}: KanbanProps<T>) {
  const reduced = useReducedMotionConfig();
  const id = React.useId();
  const [lifted, setLifted] = React.useState<string | null>(null);
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const [message, setMessage] = React.useState("");
  const latest = React.useRef(columns);
  latest.current = columns;
  const before = React.useRef<KanbanColumn<T>[]>(columns);
  const cards = React.useRef(new Map<string, HTMLButtonElement>());
  const lists = React.useRef(new Map<string, HTMLElement>());
  /** A drag ends with a click on the card too, which shouldn't open it. */
  const wasDragged = React.useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const where = (key: string, list = latest.current) => {
    const place = locate(list, key, getKey);
    if (!place) return "";
    const column = list[place.column];
    return `in ${column?.title}, position ${place.index + 1} of ${column?.items.length}`;
  };

  const report = (key: string, snapshot: KanbanColumn<T>[]) => {
    const from = locate(snapshot, key, getKey);
    const to = locate(latest.current, key, getKey);
    if (!from || !to || (from.column === to.column && from.index === to.index)) return;
    const item = latest.current[to.column]?.items[to.index] as T;
    onCardMove?.({
      item,
      from: snapshot[from.column]?.id ?? "",
      to: latest.current[to.column]?.id ?? "",
      index: to.index,
    });
  };

  // A moved card can lose focus as it changes column; give it back.
  React.useLayoutEffect(() => {
    if (lifted === null) return;
    const card = cards.current.get(lifted);
    if (card && document.activeElement !== card) card.focus();
  });

  /* ---------- Keyboard ---------- */

  const drop = (key: string) => {
    setLifted(null);
    setMessage(`${labelOf(key)} dropped ${where(key)}.`);
    report(key, before.current);
  };

  const labelOf = (key: string) => {
    const place = locate(latest.current, key, getKey);
    const item = place ? latest.current[place.column]?.items[place.index] : undefined;
    return item ? getLabel(item) : "";
  };

  const onKeyDown = (event: React.KeyboardEvent, key: string) => {
    if (drag) return;
    // The browser turns this into a click.
    if (event.key === "Enter" && onCardClick && lifted !== key) return;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (lifted === key) drop(key);
      else {
        before.current = latest.current;
        setLifted(key);
        setMessage(
          `${labelOf(key)} picked up, ${where(key)}. Arrow keys move it, Space drops it, Escape cancels.`,
        );
      }
      return;
    }
    if (lifted !== key) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onColumnsChange(before.current);
      setLifted(null);
      setMessage(`Cancelled. ${labelOf(key)} is back ${where(key, before.current)}.`);
      return;
    }
    const place = locate(latest.current, key, getKey);
    if (!place) return;
    let to: Place | null = null;
    if (event.key === "ArrowUp") to = { column: place.column, index: place.index - 1 };
    if (event.key === "ArrowDown") to = { column: place.column, index: place.index + 1 };
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const column = place.column + (event.key === "ArrowLeft" ? -1 : 1);
      const target = latest.current[column];
      if (target) to = { column, index: Math.min(place.index, target.items.length) };
    }
    if (!to) return;
    event.preventDefault();
    const size = latest.current[to.column]?.items.length ?? 0;
    if (to.column === place.column && (to.index < 0 || to.index >= size)) return;
    const next = moveCard(latest.current, key, to, getKey);
    onColumnsChange(next);
    setMessage(`${labelOf(key)} moved ${where(key, next)}.`);
  };

  /* ---------- Pointer ---------- */

  /** The column and slot under the pointer, measured without the cards' running animations. */
  const slotAt = (pointX: number, pointY: number, key: string): Place | null => {
    let best: { column: number; distance: number } | null = null;
    latest.current.forEach((column, index) => {
      const list = lists.current.get(column.id);
      if (!list) return;
      const box = list.getBoundingClientRect();
      const distance =
        pointX < box.left ? box.left - pointX : pointX > box.right ? pointX - box.right : 0;
      if (!best || distance < best.distance) best = { column: index, distance };
    });
    if (!best) return null;
    const columnIndex = (best as { column: number }).column;
    const column = latest.current[columnIndex];
    const list = column && lists.current.get(column.id);
    if (!column || !list) return null;
    const top = list.getBoundingClientRect().top;
    let index = 0;
    for (const item of column.items) {
      const itemKey = getKey(item);
      if (itemKey === key) continue;
      const card = cards.current.get(itemKey)?.parentElement;
      if (!card) continue;
      if (top + card.offsetTop + card.offsetHeight / 2 < pointY) index++;
    }
    return { column: columnIndex, index };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>, key: string) => {
    if (event.button !== 0 || lifted || drag) return;
    const card = event.currentTarget;
    const box = card.getBoundingClientRect();
    const start = { x: event.clientX, y: event.clientY };
    const offset = { x: event.clientX - box.left, y: event.clientY - box.top };
    const snapshot = latest.current;
    let started = false;

    const move = (moveEvent: PointerEvent) => {
      if (!started) {
        if (Math.hypot(moveEvent.clientX - start.x, moveEvent.clientY - start.y) < 5) return;
        started = true;
        wasDragged.current = true;
        x.set(box.left);
        y.set(box.top);
        setDrag({ key, width: box.width, dropping: false });
        document.body.style.userSelect = "none";
      }
      x.set(moveEvent.clientX - offset.x);
      y.set(moveEvent.clientY - offset.y);
      const slot = slotAt(moveEvent.clientX, moveEvent.clientY, key);
      const now = locate(latest.current, key, getKey);
      if (slot && now && (slot.column !== now.column || slot.index !== now.index))
        onColumnsChange(moveCard(latest.current, key, slot, getKey));
    };

    const finish = (cancel: boolean) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancelled);
      window.removeEventListener("keydown", onEscape);
      document.body.style.userSelect = "";
      if (!started) return;
      // The drag's own click, if there is one, comes before this.
      setTimeout(() => {
        wasDragged.current = false;
      });
      if (cancel) onColumnsChange(snapshot);
      setDrag((current) => (current ? { ...current, dropping: true } : current));
      // Settle the floating card into its slot, then hand back to the real one.
      requestAnimationFrame(() => {
        const slot = cards.current.get(key)?.parentElement;
        const list = slot?.parentElement;
        const done = () => {
          setDrag(null);
          if (!cancel) report(key, snapshot);
          cards.current.get(key)?.focus({ preventScroll: true });
        };
        if (!slot || !list || reduced) return done();
        const listBox = list.getBoundingClientRect();
        const left = listBox.left + slot.offsetLeft;
        const top = listBox.top + slot.offsetTop;
        animate(x, left, spring.smooth);
        animate(y, top, spring.smooth).then(done);
      });
    };
    const up = () => finish(false);
    const cancelled = () => finish(true);
    const onEscape = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === "Escape") finish(true);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancelled);
    window.addEventListener("keydown", onEscape);
  };

  const dragged = drag
    ? (() => {
        const place = locate(columns, drag.key, getKey);
        return place ? columns[place.column]?.items[place.index] : undefined;
      })()
    : undefined;
  const target = drag ? locate(columns, drag.key, getKey)?.column : undefined;

  return (
    <section
      aria-label={label}
      data-slot="kanban"
      className={cn("flex w-full gap-4 overflow-x-auto pb-2", className)}
    >
      <LayoutGroup id={id}>
        {columns.map((column, columnIndex) => {
          const headingId = `${id}-${column.id}`;
          return (
            <div
              key={column.id}
              data-slot="kanban-column"
              data-target={target === columnIndex || undefined}
              className={cn(
                "flex min-w-52 flex-1 basis-0 flex-col gap-3 rounded-xl bg-muted/60 p-3 transition-shadow duration-(--duration-fast)",
                target === columnIndex && "ring-2 ring-ring/40",
              )}
            >
              <div className="flex items-center justify-between px-1">
                <h3 id={headingId} className="text-sm font-semibold">
                  {column.title}
                </h3>
                <motion.span
                  key={column.items.length}
                  aria-hidden="true"
                  initial={reduced ? false : { scale: 1.3 }}
                  animate={{ scale: 1 }}
                  transition={spring.bouncy}
                  className="min-w-6 rounded-full bg-background px-1.5 text-center text-xs font-medium text-muted-foreground tabular-nums"
                >
                  {column.items.length}
                </motion.span>
              </div>
              <ul
                ref={(element) => {
                  if (element) lists.current.set(column.id, element);
                  else lists.current.delete(column.id);
                }}
                aria-labelledby={headingId}
                className="relative grid min-h-20 content-start gap-2"
              >
                {column.items.length === 0 && (
                  <li
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground"
                  >
                    Drop cards here
                  </li>
                )}
                {column.items.map((item) => {
                  const key = getKey(item);
                  const placeholder = drag?.key === key;
                  return (
                    <motion.li
                      key={key}
                      layout="position"
                      layoutId={key}
                      transition={reduced ? { duration: 0 } : spring.smooth}
                    >
                      <motion.button
                        ref={(element) => {
                          if (element) cards.current.set(key, element);
                          else cards.current.delete(key);
                        }}
                        type="button"
                        data-slot="kanban-card"
                        data-lifted={lifted === key || undefined}
                        aria-pressed={lifted === key}
                        aria-describedby={`${id}-hint`}
                        onPointerDown={(event) => onPointerDown(event, key)}
                        onKeyDown={(event) => onKeyDown(event, key)}
                        // Firefox clicks when Space is let go, unless it's stopped here.
                        onKeyUp={(event) => event.key === " " && event.preventDefault()}
                        onClick={() => {
                          if (!wasDragged.current && lifted === null) onCardClick?.(item);
                        }}
                        onBlur={() => {
                          if (lifted !== key) return;
                          requestAnimationFrame(() => {
                            if (document.activeElement !== cards.current.get(key)) drop(key);
                          });
                        }}
                        animate={{ scale: lifted === key && !reduced ? 1.03 : 1 }}
                        transition={spring.snappy}
                        className={cn(
                          "block w-full touch-none rounded-lg border bg-surface p-3 text-left text-sm text-surface-foreground shadow-xs select-none",
                          "cursor-grab outline-none transition-[box-shadow,border-color] duration-(--duration-fast)",
                          "hover:border-ring/50 focus-visible:ring-3 focus-visible:ring-ring/40",
                          lifted === key && "border-ring/60 shadow-lg",
                          placeholder &&
                            "border-dashed border-ring/50 bg-transparent shadow-none [&>*]:invisible",
                        )}
                      >
                        {renderCard(item)}
                      </motion.button>
                    </motion.li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </LayoutGroup>
      <span id={`${id}-hint`} hidden>
        {onCardClick && "Press Enter to open. "}Press Space to pick up. The arrow keys move it, left
        and right to other columns. Space drops it, Escape cancels.
      </span>
      <span role="status" aria-live="assertive" className="sr-only">
        {message}
      </span>
      {drag &&
        dragged !== undefined &&
        createPortal(
          <motion.div
            aria-hidden="true"
            data-slot="kanban-drag"
            style={{ x, y, width: drag.width }}
            initial={{ rotate: 0, scale: 1 }}
            animate={
              drag.dropping || reduced ? { rotate: 0, scale: 1 } : { rotate: 2.5, scale: 1.03 }
            }
            transition={spring.snappy}
            className="pointer-events-none fixed top-0 left-0 z-50 cursor-grabbing rounded-lg border bg-surface p-3 text-left text-sm text-surface-foreground shadow-2xl"
          >
            {renderCard(dragged)}
          </motion.div>,
          document.body,
        )}
    </section>
  );
}

export type { KanbanColumn, KanbanMove, KanbanProps };
export { Kanban };
