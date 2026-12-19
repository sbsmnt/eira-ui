"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A picture with spots to press, each with something to say.
 *
 *   <ImageHotspots
 *     src="/room.jpg"
 *     alt="A living room with a green sofa"
 *     width={1600}
 *     height={1000}
 *     spots={[
 *       { id: "sofa", x: 42, y: 68, title: "The sofa", content: "Wool, in four colours." },
 *     ]}
 *   />
 *
 * Places are percentages from the top left, so they stay put at any size. `zoom` moves in on
 * the chosen spot, `steps` adds buttons to go through them in order, and `legend` lists them
 * below, which helps where spots are close together.
 *
 * To let people place spots themselves, pass `onAdd` and `onMove`: press the picture to add one,
 * and drag it or use the arrow keys to move it.
 */

type Hotspot = {
  id: string;
  /** From the left, in percent. */
  x: number;
  /** From the top, in percent. */
  y: number;
  /** Names the spot, and heads its card. */
  title: string;
  content?: React.ReactNode;
  /** In the spot, instead of what `variant` draws. */
  icon?: React.ReactNode;
};

type ImageHotspotsProps = Omit<React.ComponentProps<"figure">, "children"> & {
  src: string;
  /** Describes the picture without its spots. */
  alt: string;
  /** Its real size, or any two numbers with the same shape. */
  width: number;
  height: number;
  spots: Hotspot[];
  /** A dot with a ripple, a number or a plus. Default "dot". */
  variant?: "dot" | "number" | "plus";
  /** How far to move in on the chosen spot, such as 1.6. Default 1: not at all. */
  zoom?: number;
  /** Buttons to go to the next and the one before. */
  steps?: boolean;
  /** Lists the spots under the picture. */
  legend?: boolean;
  /** The chosen spot, or null. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (id: string | null) => void;
  /** Runs when the picture is pressed, with where, in percent. */
  onAdd?: (place: { x: number; y: number }) => void;
  /** Runs as a spot is moved, with where to, in percent. */
  onMove?: (id: string, place: { x: number; y: number }) => void;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 10) / 10;

function ImageHotspots({
  src,
  alt,
  width,
  height,
  spots,
  variant = "dot",
  zoom: zoomProp = 1,
  steps = false,
  legend = false,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  onAdd,
  onMove,
  className,
  ...props
}: ImageHotspotsProps) {
  const reduced = useReducedMotionConfig();
  const picture = React.useRef<HTMLDivElement>(null);
  const buttons = React.useRef(new Map<string, HTMLButtonElement>());
  const anchor = React.useRef<HTMLButtonElement | null>(null);
  const [own, setOwn] = React.useState(defaultSelected);
  const [pointed, setPointed] = React.useState<string | null>(null);

  const selected = selectedProp === undefined ? own : selectedProp;
  const index = spots.findIndex(({ id }) => id === selected);
  const current = spots[index];
  const pick = (id: string | null) => {
    if (selectedProp === undefined) setOwn(id);
    if (id !== selected) onSelectedChange?.(id);
  };

  // The card keeps its words while it fades away.
  const last = React.useRef(current);
  if (current) last.current = current;
  const shown = current ?? last.current;

  // The card hangs on the spot's own button. It's found once the buttons are there.
  const [, setReady] = React.useState(false);
  React.useEffect(() => setReady(true), []);
  if (current) anchor.current = buttons.current.get(current.id) ?? null;

  // Placing spots on a picture that moves away would be maddening.
  const zoom = onAdd || onMove ? 1 : Math.max(1, zoomProp);
  const scale = current ? zoom : 1;
  /** Brings the spot to the middle, as far as the picture's edges allow. */
  const shift = (at: number) => clamp(50 - scale * at, 100 - 100 * scale, 0);
  const moveX = current ? shift(current.x) : 0;
  const moveY = current ? shift(current.y) : 0;
  const transition = reduced ? { duration: 0 } : spring.smooth;

  /* ---- Placing ---- */

  const placeOf = (event: { clientX: number; clientY: number }) => {
    const box = picture.current?.getBoundingClientRect();
    if (!box?.width || !box.height) return null;
    return {
      x: round(clamp(((event.clientX - box.left) / box.width) * 100, 0, 100)),
      y: round(clamp(((event.clientY - box.top) / box.height) * 100, 0, 100)),
    };
  };
  const closing = React.useRef(false);
  const drag = React.useRef<{ x: number; y: number; held: boolean; moved: boolean } | null>(null);

  const nudge = (event: React.KeyboardEvent, spot: Hotspot) => {
    if (!onMove) return;
    const step = event.shiftKey ? 5 : 1;
    const by = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[event.key];
    if (!by) return;
    event.preventDefault();
    const [dx = 0, dy = 0] = by;
    onMove(spot.id, {
      x: round(clamp(spot.x + dx, 0, 100)),
      y: round(clamp(spot.y + dy, 0, 100)),
    });
  };

  const go = (by: number) => {
    const next = spots[(index + by + spots.length) % spots.length];
    if (next) pick(next.id);
  };

  return (
    <figure
      data-slot="image-hotspots"
      className={cn("grid w-full min-w-0 gap-4", className)}
      {...props}
    >
      <div
        ref={picture}
        className="relative isolate w-full overflow-clip rounded-xl bg-muted select-none"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        {/* biome-ignore lint/performance/noImgElement: framework-agnostic; pass an optimised URL */}
        <motion.img
          src={src}
          alt={alt}
          draggable={false}
          initial={false}
          animate={{ x: `${moveX}%`, y: `${moveY}%`, scale }}
          transition={transition}
          style={{ originX: 0, originY: 0 }}
          onPointerDown={() => {
            closing.current = current !== undefined;
          }}
          onClick={(event) => {
            // With a card open, the press was to close it.
            const place = onAdd && !closing.current ? placeOf(event) : null;
            if (place) onAdd?.(place);
          }}
          className={cn("size-full object-cover", onAdd && "cursor-crosshair")}
        />
        {spots.map((spot, at) => {
          const chosen = spot.id === selected;
          return (
            <motion.div
              key={spot.id}
              className={cn("absolute size-0", chosen && "z-10")}
              initial={false}
              // Moves along with the picture, but stays the same size.
              animate={{
                left: `${moveX + scale * spot.x}%`,
                top: `${moveY + scale * spot.y}%`,
              }}
              transition={onMove ? { duration: 0 } : transition}
            >
              <button
                ref={(node) => {
                  if (node) buttons.current.set(spot.id, node);
                  else buttons.current.delete(spot.id);
                }}
                type="button"
                data-hotspot=""
                aria-label={spot.title}
                aria-haspopup="dialog"
                aria-expanded={chosen}
                onClick={(event) => {
                  const moved = drag.current?.moved;
                  drag.current = null;
                  // The end of a drag isn't a press. One from the keyboard always is.
                  if (moved && event.detail > 0) return;
                  pick(chosen ? null : spot.id);
                }}
                onKeyDown={(event) => nudge(event, spot)}
                onPointerDown={(event) => {
                  if (!onMove || event.button !== 0) return;
                  drag.current = { x: event.clientX, y: event.clientY, held: true, moved: false };
                  event.currentTarget.setPointerCapture?.(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const held = drag.current;
                  if (!onMove || !held?.held) return;
                  if (!held.moved) {
                    if (Math.hypot(event.clientX - held.x, event.clientY - held.y) < 4) return;
                    held.moved = true;
                  }
                  const place = placeOf(event);
                  if (place) onMove(spot.id, place);
                }}
                onPointerUp={() => {
                  if (drag.current) drag.current.held = false;
                }}
                onPointerCancel={() => {
                  drag.current = null;
                }}
                className={cn(
                  "group/spot absolute -top-5 -left-5 grid size-10 cursor-pointer place-items-center rounded-full outline-none",
                  onMove && "cursor-grab touch-none active:cursor-grabbing",
                )}
              >
                <Dot
                  variant={variant}
                  number={at + 1}
                  icon={spot.icon}
                  chosen={chosen}
                  lit={pointed === spot.id}
                />
              </button>
            </motion.div>
          );
        })}
      </div>

      <Popover
        open={current !== undefined}
        onOpenChange={(open) => {
          if (!open) pick(null);
        }}
      >
        <PopoverAnchor virtualRef={anchor as React.RefObject<HTMLButtonElement>} />
        <PopoverContent
          side="top"
          sideOffset={4}
          aria-label={shown?.title}
          // The spot may be on its way somewhere.
          updatePositionStrategy={zoom > 1 || onMove ? "always" : "optimized"}
          onOpenAutoFocus={(event) => {
            // The first thing to read is the card, not its last button.
            event.preventDefault();
            (event.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (last.current) {
              buttons.current.get(last.current.id)?.focus({ preventScroll: true });
            }
          }}
          onInteractOutside={(event) => {
            // Another spot, or the list, picks for itself.
            if ((event.target as Element | null)?.closest?.("[data-hotspot]")) {
              event.preventDefault();
            }
          }}
        >
          {shown && (
            <motion.div
              key={shown.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid gap-1.5"
            >
              <p className="font-semibold">{shown.title}</p>
              {shown.content && <div className="text-muted-foreground">{shown.content}</div>}
            </motion.div>
          )}
          {steps && spots.length > 1 && (
            <div className="mt-3 flex items-center gap-2 border-t pt-3">
              <span className="mr-auto text-xs text-muted-foreground tabular-nums">
                {Math.max(0, index) + 1} of {spots.length}
              </span>
              <Button size="sm" variant="outline" onClick={() => go(-1)}>
                Back
              </Button>
              <Button size="sm" onClick={() => go(1)}>
                Next
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>

      {legend && (
        <figcaption>
          <ol className="flex flex-wrap gap-2 text-sm">
            {spots.map((spot, at) => (
              <li key={spot.id}>
                <button
                  type="button"
                  data-hotspot=""
                  aria-pressed={spot.id === selected}
                  onClick={() => pick(spot.id === selected ? null : spot.id)}
                  onPointerEnter={() => setPointed(spot.id)}
                  onPointerLeave={() => setPointed(null)}
                  className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary/10"
                >
                  <span className="text-xs text-muted-foreground tabular-nums">{at + 1}</span>
                  {spot.title}
                </button>
              </li>
            ))}
          </ol>
        </figcaption>
      )}
    </figure>
  );
}

function Dot({
  variant,
  number,
  icon,
  chosen,
  lit,
}: {
  variant: NonNullable<ImageHotspotsProps["variant"]>;
  number: number;
  icon?: React.ReactNode;
  chosen: boolean;
  /** Pointed at in the list. */
  lit: boolean;
}) {
  const small = variant === "dot" && !icon;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid place-items-center rounded-full bg-white text-xs font-semibold text-neutral-900 shadow-md ring-1 ring-black/15 tabular-nums [&>svg]:size-3.5",
        "transition-[scale,background-color,color] duration-(--duration-slow) ease-(--ease-spring)",
        "group-hover/spot:scale-115 group-focus-visible/spot:ring-3 group-focus-visible/spot:ring-ring",
        small ? "size-4" : "size-7",
        (chosen || lit) &&
          "scale-125 bg-primary text-primary-foreground group-hover/spot:scale-125",
      )}
    >
      {small && !chosen && (
        <span className="absolute inset-0 animate-ping rounded-full bg-white/70 [animation-duration:2.4s] motion-reduce:hidden" />
      )}
      {small && <span className="relative size-1.5 rounded-full bg-current" />}
      {!small &&
        (icon ??
          (variant === "number" ? (
            number
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className={cn(
                "transition-[rotate] duration-(--duration-slow) ease-(--ease-spring)",
                chosen && "rotate-45",
              )}
            >
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
          )))}
    </span>
  );
}

export { type Hotspot, ImageHotspots, type ImageHotspotsProps };
