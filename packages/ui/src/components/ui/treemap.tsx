"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Nested rectangles sized by value, to see what makes up a whole: revenue by category, then
 * by product inside each one.
 *
 *   <Treemap
 *     label="Revenue by category"
 *     data={[
 *       { name: "Tops", children: [{ name: "Shirts", value: 42000 }, { name: "Knitwear", value: 18000 }] },
 *       { name: "Bottoms", children: [{ name: "Jeans", value: 31000 }, { name: "Shorts", value: 9000 }] },
 *       { name: "Accessories", value: 12000 },
 *     ]}
 *     format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
 *     className="h-80"
 *   />
 *
 * A node's value is its own `value` or the sum of its children. Tiles are laid out as close
 * to square as they can be. A tile with children is a button: choosing it zooms in, the
 * other tiles fade and its children grow in its place; the trail above the map zooms back
 * out. Each category takes a chart colour, and the tiles inside it shade from strong to
 * light by size. Labels show where a tile has room for them, and pointing at any tile shows
 * its name, value and share.
 */

type TreemapNode = {
  name: string;
  value?: number;
  children?: TreemapNode[];
  /** Any CSS colour. Defaults to the chart colours, in turn, for the top level. */
  color?: string;
};

type TreemapProps = Omit<React.ComponentProps<"div">, "children"> & {
  data: TreemapNode[];
  /** Names the map for screen readers and starts the trail when zoomed in. */
  label: string;
  format?: Intl.NumberFormatOptions;
  locale?: string;
};

type Rect = { x: number; y: number; width: number; height: number };
type Tile = Rect & {
  node: TreemapNode;
  total: number;
  /** The tile's colour, for its edge and the tooltip's dot. */
  color: string;
  /** Its background: the colour mixed into the surface, so text reads on any chart colour. */
  fill: string;
};

const palette = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function totalOf(node: TreemapNode): number {
  if (node.children?.length) return node.children.reduce((sum, child) => sum + totalOf(child), 0);
  return Math.max(0, node.value ?? 0);
}

/** The worst (largest) aspect ratio in a row of areas laid along a side of this length. */
function worst(row: number[], side: number) {
  const sum = row.reduce((total, area) => total + area, 0);
  const largest = Math.max(...row);
  const smallest = Math.min(...row);
  return Math.max((side * side * largest) / (sum * sum), (sum * sum) / (side * side * smallest));
}

/**
 * Squarified treemap layout (Bruls, Huizing and van Wijk): fills the box with one rectangle
 * per value, largest first, keeping each as close to square as the rest allow.
 */
function squarify(values: number[], box: Rect): Rect[] {
  const sum = values.reduce((total, value) => total + value, 0);
  if (!sum || box.width <= 0 || box.height <= 0)
    return values.map(() => ({ ...box, width: 0, height: 0 }));
  const scale = (box.width * box.height) / sum;
  const areas = values.map((value) => value * scale);
  const rects: Rect[] = [];
  let { x, y, width, height } = box;
  let row: number[] = [];

  const place = () => {
    const rowSum = row.reduce((total, area) => total + area, 0);
    if (width >= height) {
      // A column down the left side.
      const columnWidth = rowSum / height;
      let top = y;
      for (const area of row) {
        const tall = area / columnWidth;
        rects.push({ x, y: top, width: columnWidth, height: tall });
        top += tall;
      }
      x += columnWidth;
      width -= columnWidth;
    } else {
      // A row along the top.
      const rowHeight = rowSum / width;
      let left = x;
      for (const area of row) {
        const wide = area / rowHeight;
        rects.push({ x: left, y, width: wide, height: rowHeight });
        left += wide;
      }
      y += rowHeight;
      height -= rowHeight;
    }
    row = [];
  };

  let index = 0;
  while (index < areas.length) {
    const area = areas[index] as number;
    const side = Math.min(width, height);
    if (row.length === 0 || worst([...row, area], side) <= worst(row, side)) {
      row.push(area);
      index += 1;
    } else {
      place();
    }
  }
  if (row.length) place();
  return rects;
}

/** The box's size, kept up to date; a sensible guess until it's measured. */
function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = React.useState({ width: 640, height: 320 });
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width && height) setSize({ width, height });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

function Treemap({ data, label, format, locale, className, ...props }: TreemapProps) {
  const reduced = useReducedMotionConfig();
  const box = React.useRef<HTMLDivElement>(null);
  const size = useSize(box);
  // The trail of nodes zoomed into, from the top.
  const [path, setPath] = React.useState<TreemapNode[]>([]);
  const [hovered, setHovered] = React.useState<Tile | null>(null);
  const [pointer, setPointer] = React.useState({ x: 0, y: 0 });
  const firstTile = React.useRef<HTMLElement | null>(null);
  const zoomed = React.useRef(false);

  const parent = path[path.length - 1];
  const nodes = parent?.children ?? data;
  const levelColor =
    parent?.color ??
    (parent ? palette[data.indexOf(path[0] as TreemapNode) % palette.length] : undefined);
  const levelTotal = nodes.reduce((sum, node) => sum + totalOf(node), 0) || 1;

  const tiles: Tile[] = React.useMemo(() => {
    const sorted = nodes
      .map((node, index) => ({ node, total: totalOf(node), index }))
      .filter((entry) => entry.total > 0)
      .sort((a, b) => b.total - a.total);
    const rects = squarify(
      sorted.map((entry) => entry.total),
      { x: 0, y: 0, width: size.width, height: size.height },
    );
    return sorted.map((entry, rank) => {
      const rect = rects[rank] as Rect;
      // Top-level tiles take a colour each; inside a category, its colour fades by rank.
      const color =
        levelColor ?? entry.node.color ?? palette[entry.index % palette.length] ?? "var(--chart-1)";
      const strength = levelColor
        ? Math.round(55 - (rank / Math.max(1, sorted.length - 1)) * 33)
        : 40;
      const fill = `color-mix(in oklab, ${color} ${strength}%, var(--surface))`;
      return { ...rect, node: entry.node, total: entry.total, color, fill };
    });
  }, [nodes, size, levelColor]);

  // After zooming, move focus into the new level so keyboard users carry on from there.
  React.useEffect(() => {
    if (!zoomed.current) return;
    zoomed.current = false;
    firstTile.current?.focus();
  });

  const zoomTo = (next: TreemapNode[]) => {
    zoomed.current = true;
    setHovered(null);
    setPath(next);
  };

  const number = new Intl.NumberFormat(locale, format);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const describe = (tile: Tile) =>
    `${tile.node.name}: ${number.format(tile.total)}, ${percent.format(tile.total / levelTotal)}`;
  const levelKey = path.map((node) => node.name).join("/");

  return (
    <div
      data-slot="treemap"
      className={cn("grid h-80 grid-rows-[auto_minmax(0,1fr)] gap-2", className)}
      {...props}
    >
      <nav
        aria-label={`${label}: zoom level`}
        className="flex min-h-6 flex-wrap items-center gap-1 text-sm"
      >
        {path.length === 0 ? (
          <span className="font-medium">{label}</span>
        ) : (
          <>
            <button
              type="button"
              onClick={() => zoomTo([])}
              className="cursor-pointer rounded-sm text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {label}
            </button>
            {path.map((node, index) => (
              <React.Fragment key={node.name}>
                <span aria-hidden="true" className="text-muted-foreground">
                  /
                </span>
                {index === path.length - 1 ? (
                  <span aria-current="location" className="font-medium">
                    {node.name}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => zoomTo(path.slice(0, index + 1))}
                    className="cursor-pointer rounded-sm text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {node.name}
                  </button>
                )}
              </React.Fragment>
            ))}
          </>
        )}
      </nav>

      <div
        ref={box}
        className="relative min-h-0"
        onPointerLeave={() => setHovered(null)}
        onPointerMove={(event) => {
          const rect = box.current?.getBoundingClientRect();
          if (rect) setPointer({ x: event.clientX - rect.left, y: event.clientY - rect.top });
        }}
      >
        <AnimatePresence initial={!reduced} mode="popLayout">
          <motion.ul
            key={levelKey}
            aria-label={parent ? parent.name : label}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.smooth }}
          >
            {tiles.map((tile, index) => {
              const hasChildren = Boolean(tile.node.children?.length);
              const roomy = tile.width > 72 && tile.height > 40;
              const tight = tile.width > 44 && tile.height > 22;
              const content = (
                <span className="flex h-full flex-col justify-between overflow-hidden p-2 text-left">
                  {tight && (
                    <span className="truncate text-xs font-medium sm:text-sm">
                      {tile.node.name}
                    </span>
                  )}
                  {roomy && (
                    <span className="truncate text-xs tabular-nums opacity-80">
                      {number.format(tile.total)}
                      {hasChildren && ` · ${tile.node.children?.length}`}
                    </span>
                  )}
                </span>
              );
              const style = {
                left: tile.x,
                top: tile.y,
                width: tile.width,
                height: tile.height,
              };
              const tileClass = cn(
                "absolute inset-0 m-px block rounded-md text-foreground outline-none",
                "transition-[filter,box-shadow] duration-(--duration-fast)",
                "hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              );
              return (
                <motion.li
                  key={tile.node.name}
                  data-slot="treemap-tile"
                  className="absolute"
                  initial={false}
                  animate={style}
                  transition={reduced ? { duration: 0 } : spring.smooth}
                  onPointerEnter={() => setHovered(tile)}
                >
                  {hasChildren ? (
                    <button
                      ref={
                        index === 0
                          ? (element) => {
                              firstTile.current = element;
                            }
                          : undefined
                      }
                      type="button"
                      aria-label={`${describe(tile)}. Show ${tile.node.children?.length} inside`}
                      onClick={() => zoomTo([...path, tile.node])}
                      className={cn(tileClass, "cursor-zoom-in")}
                      style={{
                        backgroundColor: tile.fill,
                        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${tile.color} 55%, transparent)`,
                      }}
                    >
                      {content}
                    </button>
                  ) : (
                    <div
                      ref={
                        index === 0
                          ? (element) => {
                              firstTile.current = element;
                            }
                          : undefined
                      }
                      tabIndex={index === 0 ? -1 : undefined}
                      aria-label={describe(tile)}
                      role="img"
                      className={tileClass}
                      style={{
                        backgroundColor: tile.fill,
                        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${tile.color} 55%, transparent)`,
                      }}
                    >
                      {content}
                    </div>
                  )}
                </motion.li>
              );
            })}
          </motion.ul>
        </AnimatePresence>

        <AnimatePresence>
          {hovered && (
            // Follows the pointer, flipping to the other side near the right and bottom edges.
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 z-10"
              initial={{ opacity: 0, x: pointer.x, y: pointer.y }}
              animate={{ opacity: 1, x: pointer.x, y: pointer.y }}
              exit={{ opacity: 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { x: spring.snappy, y: spring.snappy, opacity: { duration: duration.fast } }
              }
            >
              <div
                className={cn(
                  "rounded-md border bg-surface px-2.5 py-1.5 text-xs whitespace-nowrap text-surface-foreground shadow-md",
                  pointer.x > size.width * 0.7 ? "-translate-x-[calc(100%+12px)]" : "translate-x-3",
                  pointer.y > size.height * 0.7
                    ? "-translate-y-[calc(100%+12px)]"
                    : "translate-y-3",
                )}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: hovered.color }}
                  />
                  {hovered.node.name}
                </span>
                <span className="mt-0.5 block text-muted-foreground tabular-nums">
                  {number.format(hovered.total)} · {percent.format(hovered.total / levelTotal)}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export { squarify, Treemap, type TreemapNode, type TreemapProps };
