import type { StepPattern } from "@eira/ui/components/step-sequencer";
import { cn } from "@eira/ui/lib/utils";
import { tracks } from "./kits";

/**
 * Everything drawn here is a flat shape with straight edges, given depth: its lower and right
 * edges are swept down and to the right, and the front goes on top.
 */

/**
 * The lettering, on a grid 10 high. Outlines run clockwise and holes anticlockwise, which is how
 * `sidesOf` can tell which way an edge faces.
 */
const glyphs: Record<string, { width: number; path: string }> = {
  A: { width: 8, path: "M1 0H7V1H8V10H5V7H3V10H0V1H1Z M3 3V4H5V3Z" },
  B: { width: 8, path: "M0 0H7V1H8V4H7V6H8V9H7V10H0Z M3 2V4H5V2Z M3 6V8H5V6Z" },
  C: { width: 8, path: "M1 0H8V3H3V7H8V10H1V9H0V1H1Z" },
  E: { width: 8, path: "M0 0H8V3H3V4H7V6H3V7H8V10H0Z" },
  I: { width: 3, path: "M0 0H3V10H0Z" },
  K: { width: 8, path: "M0 0H3V4H4V3H5V0H8V4H7V6H8V10H5V7H4V6H3V10H0Z" },
  L: { width: 8, path: "M0 0H3V7H8V10H1V9H0Z" },
  O: { width: 8, path: "M1 0H7V1H8V9H7V10H1V9H0V1H1Z M3 3V7H5V3Z" },
  P: { width: 8, path: "M0 0H7V1H8V6H7V7H3V10H0Z M3 3V4H5V3Z" },
  R: { width: 8, path: "M0 0H7V1H8V5H7V6H8V10H5V7H3V10H0Z M3 3V4H5V3Z" },
  S: { width: 8, path: "M1 0H8V3H3V4H7V5H8V9H7V10H0V7H5V6H1V5H0V1H1Z" },
  T: { width: 9, path: "M0 0H9V3H6V10H3V3H0Z" },
  U: { width: 8, path: "M0 0H3V7H5V0H8V9H7V10H1V9H0Z" },
};

export function glyphOf(letter: string) {
  const glyph = glyphs[letter];
  if (!glyph) throw new Error(`There's no letter for "${letter}" in blocks.tsx`);
  return glyph;
}

type Point = [number, number];

/** The corners of each outline in a path made of M, H, V and Z. */
function cornersOf(path: string) {
  const loops: Point[][] = [];
  let x = 0;
  let y = 0;
  for (const [, command, first, second] of path.matchAll(/([MHVZ])([\d.]*) ?([\d.]*)/g)) {
    if (command === "Z") continue;
    if (command === "M") {
      x = Number(first);
      y = Number(second);
      loops.push([]);
    } else if (command === "H") x = Number(first);
    else y = Number(first);
    loops.at(-1)?.push([x, y]);
  }
  return loops;
}

function sidesOf(path: string, depth: number) {
  return (
    cornersOf(path)
      .flatMap((corners) =>
        corners.map((from, i) => ({ from, to: corners[(i + 1) % corners.length] ?? from })),
      )
      // Going down is an edge that faces right, and going left is one that faces down.
      .filter(({ from, to }) => to[1] > from[1] || to[0] < from[0])
      .map(({ from: [ax, ay], to: [bx, by] }) => {
        return {
          facing: ax === bx ? ("right" as const) : ("under" as const),
          near: ax + ay + bx + by,
          path: `M${ax} ${ay}L${bx} ${by}L${bx + depth} ${by + depth}L${ax + depth} ${ay + depth}Z`,
        };
      })
      // The nearest go on last.
      .sort((a, b) => a.near - b.near)
  );
}

/** Goes inside an `<svg>`. Leave `depth` of room below it and to its right. */
export function Extruded({
  path,
  depth,
  front,
  right,
  under,
}: {
  path: string;
  depth: number;
  front: string;
  right: string;
  under: string;
}) {
  const paint = "transition-[fill,stroke] duration-(--duration-slow)";
  return (
    <>
      {sidesOf(path, depth).map((side) => {
        const color = side.facing === "right" ? right : under;
        return (
          <path
            key={side.path}
            d={side.path}
            // The stroke closes the hairline between two sides.
            style={{ fill: color, stroke: color, strokeWidth: 0.04 }}
            className={paint}
          />
        );
      })}
      <path
        d={path}
        fillRule="evenodd"
        style={{ fill: front }}
        // The text colour around it already fades, and fading that again would trail behind.
        className={front === "currentColor" ? undefined : paint}
      />
    </>
  );
}

/** A word in the lettering, as one path. */
function wordOf(text: string) {
  let x = 0;
  const letters = [...text].map((letter, at) => {
    const glyph = glyphOf(letter);
    const placed = { key: `${letter}${at}`, x, path: glyph.path };
    x += glyph.width + 1;
    return placed;
  });
  return { letters, width: x - 1 };
}

const DEPTH = 1.5;

/** A section's title. */
export function Title({ id, children }: { id: string; children: string }) {
  const { letters, width } = wordOf(children.toUpperCase());
  return (
    <h2 id={id}>
      <span className="sr-only">{children}</span>
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${width + DEPTH} ${10 + DEPTH}`}
        className="h-20 w-auto max-w-full sm:h-28 md:h-36"
      >
        {letters.map(({ key, x, path }) => (
          <g key={key} transform={`translate(${x})`}>
            <Extruded
              path={path}
              depth={DEPTH}
              front="currentColor"
              right="var(--side)"
              under="var(--side)"
            />
          </g>
        ))}
      </svg>
    </h2>
  );
}

/** The C on its own, for the corner of the page. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 8 10" fill="currentColor" className={className}>
      <path d={glyphOf("C").path} fillRule="evenodd" />
    </svg>
  );
}

/**
 * Where one field of colour meets the next. The buildings are the beat, twice over: each is as
 * tall as the number of sounds on that step, so it changes as you write.
 */
export function Skyline({ pattern, className }: { pattern: StepPattern; className?: string }) {
  const heights = Array.from(
    { length: 16 },
    (_, step) => tracks.filter(({ id }) => pattern[id]?.[step]).length,
  );
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 5"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-full -mb-px h-10 w-full fill-current md:h-16",
        className,
      )}
    >
      {[...heights, ...heights].map((height, at) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: the steps never change places
          key={at}
          x={at}
          y={0}
          width={1.02}
          height={5}
          style={{ transform: `scaleY(${height / 5})`, transformOrigin: "0 100%" }}
          className="transition-transform duration-(--duration-slow) ease-(--ease-spring)"
        />
      ))}
    </svg>
  );
}

export function PlayMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 10" fill="currentColor">
      <path d="M1 0h2v1h2v1h2v1h2v1h1v2H9v1H7v1H5v1H3v1H1z" />
    </svg>
  );
}

export function StopMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 10" fill="currentColor">
      <path d="M1 1h8v8H1z" />
    </svg>
  );
}
