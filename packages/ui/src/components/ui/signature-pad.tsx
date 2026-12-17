"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A place to sign: draw with a mouse, finger or pen, or type a name instead.
 *
 *   <SignaturePad label="Signature" onSignatureChange={setSignature} />
 *
 * Strokes are smoothed as they're drawn and get thinner as the pen moves faster, like ink.
 * Undo takes back the last stroke; Clear wipes them all away. Typing is there for anyone who
 * can't draw, keyboard users included, and shows the name in a handwritten style.
 *
 * `onSignatureChange` gets the signature as SVG markup, ready to store or show in an <img>,
 * or null when it's empty.
 */

type Signature = { kind: "drawn" | "typed"; svg: string };

type SignaturePadProps = {
  /** Names the pad for screen readers. Default "Signature". */
  label?: string;
  onSignatureChange?: (signature: Signature | null) => void;
  /** The faint prompt shown on the empty pad. Default "Sign here". */
  placeholder?: string;
  /** Set false to hide the option to type a name. */
  allowTyped?: boolean;
  disabled?: boolean;
  className?: string;
};

type Point = { x: number; y: number; width: number };

const width = 600;
const height = 200;
const scriptFont = '"Snell Roundhand", "Segoe Script", "Brush Script MT", cursive';

/** A smooth outline through the points, using midpoints as curve ends. */
function strokePath(points: Point[]) {
  const [first] = points;
  if (!first) return "";
  if (points.length === 1) return `M ${first.x} ${first.y} l 0.01 0`;
  let d = `M ${first.x} ${first.y}`;
  for (let at = 1; at < points.length - 1; at++) {
    const point = points[at] as Point;
    const next = points[at + 1] as Point;
    d += ` Q ${point.x} ${point.y} ${(point.x + next.x) / 2} ${(point.y + next.y) / 2}`;
  }
  const last = points[points.length - 1] as Point;
  return `${d} L ${last.x} ${last.y}`;
}

/** The average width of a stroke's points, so each stroke has one weight. */
function strokeWidth(points: Point[]) {
  return points.reduce((sum, point) => sum + point.width, 0) / Math.max(1, points.length);
}

function toSvg(content: string, box = `0 0 ${width} ${height}`) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
}

/** The strokes' bounds plus a margin, so a stored signature has no empty pad around it. */
function cropBox(strokes: Point[][]) {
  const points = strokes.flat();
  const margin = 8;
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const left = Math.min(...xs) - margin;
  const top = Math.min(...ys) - margin;
  const right = Math.max(...xs) + margin;
  const bottom = Math.max(...ys) + margin;
  return [left, top, right - left, bottom - top].map((value) => value.toFixed(1)).join(" ");
}

function escapeXml(text: string) {
  return text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
}

function SignaturePad({
  label = "Signature",
  onSignatureChange,
  placeholder = "Sign here",
  allowTyped = true,
  disabled,
  className,
}: SignaturePadProps) {
  const reduced = useReducedMotionConfig();
  const [mode, setMode] = React.useState<"draw" | "type">("draw");
  const [strokes, setStrokes] = React.useState<Point[][]>([]);
  const [current, setCurrent] = React.useState<Point[] | null>(null);
  const [typed, setTyped] = React.useState("");
  const surface = React.useRef<SVGSVGElement>(null);
  const last = React.useRef<{ x: number; y: number; time: number } | null>(null);
  const report = React.useRef(onSignatureChange);
  report.current = onSignatureChange;
  const typedId = React.useId();

  // Tell the caller whenever the signature changes.
  React.useEffect(() => {
    if (mode === "type") {
      const name = typed.trim();
      report.current?.(
        name
          ? {
              kind: "typed",
              svg: toSvg(
                `<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-family='${scriptFont}' font-size="72" fill="currentColor" stroke="none">${escapeXml(name)}</text>`,
                // Sized to the name roughly, as text can't be measured here.
                `0 0 ${Math.max(160, name.length * 34 + 40)} 110`,
              ),
            }
          : null,
      );
      return;
    }
    report.current?.(
      strokes.length
        ? {
            kind: "drawn",
            svg: toSvg(
              strokes
                .map(
                  (stroke) =>
                    `<path d="${strokePath(stroke)}" stroke-width="${strokeWidth(stroke).toFixed(2)}"/>`,
                )
                .join(""),
              cropBox(strokes),
            ),
          }
        : null,
    );
  }, [mode, strokes, typed]);

  const pointFrom = (event: React.PointerEvent): Point | null => {
    const box = surface.current?.getBoundingClientRect();
    if (!box?.width) return null;
    const x = ((event.clientX - box.left) / box.width) * width;
    const y = ((event.clientY - box.top) / box.height) * height;
    const now = event.timeStamp;
    const previous = last.current;
    let size = event.pointerType === "pen" && event.pressure ? 1.5 + event.pressure * 4 : 3.5;
    if (previous && event.pointerType !== "pen") {
      // Faster strokes come out thinner, as with real ink.
      const speed = Math.hypot(x - previous.x, y - previous.y) / Math.max(1, now - previous.time);
      size = Math.max(1.6, Math.min(4.5, 4.5 - speed * 1.2));
    }
    last.current = { x, y, time: now };
    return { x, y, width: size };
  };

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
    last.current = null;
    const point = pointFrom(event);
    if (point) setCurrent([point]);
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!current) return;
    // Coalesced events catch the moves between frames, for smoother lines; the list can be empty.
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const events = coalesced.length ? coalesced : [event.nativeEvent];
    const added: Point[] = [];
    for (const native of events) {
      const point = pointFrom({
        clientX: native.clientX,
        clientY: native.clientY,
        timeStamp: native.timeStamp,
        pointerType: native.pointerType,
        pressure: native.pressure,
      } as React.PointerEvent);
      if (point) added.push(point);
    }
    setCurrent((points) => (points ? [...points, ...added] : points));
  };

  const finish = () => {
    if (!current) return;
    setStrokes((list) => [...list, current]);
    setCurrent(null);
  };

  const empty = mode === "draw" ? strokes.length === 0 && !current : !typed.trim();
  const fade = { duration: reduced ? 0 : duration.base, ease: ease.smooth };

  return (
    <div data-slot="signature-pad" className={cn("grid w-full max-w-xl gap-2", className)}>
      <div className="relative overflow-hidden rounded-lg border bg-surface text-surface-foreground shadow-xs">
        {mode === "draw" ? (
          <svg
            ref={surface}
            role="img"
            aria-label={empty ? `${label}, empty` : `${label}, drawn`}
            viewBox={`0 0 ${width} ${height}`}
            className={cn(
              "block aspect-[3/1] w-full touch-none select-none",
              disabled ? "cursor-not-allowed opacity-60" : "cursor-crosshair",
            )}
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={finish}
            onPointerCancel={finish}
            onLostPointerCapture={finish}
          >
            <AnimatePresence>
              {strokes.map((stroke, at) => (
                <motion.path
                  // biome-ignore lint/suspicious/noArrayIndexKey: strokes are only added or removed at the end
                  key={at}
                  d={strokePath(stroke)}
                  strokeWidth={strokeWidth(stroke)}
                  initial={false}
                  // Taken away, a stroke rubs out backwards along its own line.
                  exit={{
                    pathLength: 0,
                    opacity: 0,
                    transition: { duration: reduced ? 0 : 0.35, ease: ease.smooth },
                  }}
                />
              ))}
            </AnimatePresence>
            {current && <path d={strokePath(current)} strokeWidth={strokeWidth(current)} />}
          </svg>
        ) : (
          <div className="flex aspect-[3/1] w-full items-center overflow-hidden px-[6.6%]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={typed.trim() ? "name" : "empty"}
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
                className="truncate text-[clamp(1.75rem,6vw,3.25rem)] leading-normal"
                style={{ fontFamily: scriptFont }}
              >
                {typed.trim() || " "}
              </motion.span>
            </AnimatePresence>
          </div>
        )}
        {/* The signing line, and the prompt that fades once there's a signature. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[6.6%] bottom-[22%] left-[6.6%] flex items-end gap-2 border-b border-dashed border-border text-muted-foreground"
        >
          <span className="-mb-0.5 text-lg leading-none">×</span>
          <motion.span
            animate={{ opacity: empty ? 1 : 0 }}
            transition={fade}
            className="mb-1 text-sm"
          >
            {placeholder}
          </motion.span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {allowTyped && (
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={mode}
            onValueChange={(next) => next && setMode(next as "draw" | "type")}
            aria-label="Sign by"
            disabled={disabled}
          >
            <ToggleGroupItem value="draw">Draw</ToggleGroupItem>
            <ToggleGroupItem value="type">Type</ToggleGroupItem>
          </ToggleGroup>
        )}
        {mode === "type" && (
          <Input
            size="sm"
            aria-label="Type your name"
            id={typedId}
            autoComplete="name"
            placeholder="Your full name"
            value={typed}
            disabled={disabled}
            onChange={(event) => setTyped(event.target.value)}
            className="w-auto min-w-0 flex-1"
          />
        )}
        <div className="ml-auto flex gap-1">
          {mode === "draw" && (
            <Button
              variant="ghost"
              size="sm"
              disabled={disabled || strokes.length === 0}
              onClick={() => setStrokes((list) => list.slice(0, -1))}
            >
              Undo
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled || empty}
            onClick={() => (mode === "draw" ? setStrokes([]) : setTyped(""))}
          >
            Clear
          </Button>
        </div>
      </div>
    </div>
  );
}

export type { Signature, SignaturePadProps };
export { SignaturePad };
