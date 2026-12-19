"use client";

import {
  AnimatePresence,
  type AnimationPlaybackControls,
  animate,
  motion,
  useReducedMotionConfig,
} from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A map with pins, areas and routes, to drag, zoom and fly around.
 *
 *   <MapView
 *     label="Our shops"
 *     tiles={{
 *       url: "https://tiles.example/{z}/{x}/{y}.png",
 *       attribution: <a href="https://tiles.example">© Example Maps</a>,
 *     }}
 *     pins={[{ id: "porto", lat: 41.1458, lng: -8.6139, label: "Porto", content: "Open until 6" }]}
 *   />
 *
 * Streets come as picture tiles from a provider you choose: any address with {z}, {x} and {y}
 * works. Most need an account, all need their credit shown, and each visitor's browser asks them
 * for the pictures. Without `tiles` nothing is fetched, and the map is what you draw with
 * `shapes`. `shapesFromGeoJSON` turns a GeoJSON file into some.
 *
 * The page still scrolls over it: hold ⌘ or Ctrl to zoom with the wheel, and use two fingers on a
 * touchscreen. Set `gestures="map"` when the map is the whole page. With the keyboard, the arrows
 * move it, + and − zoom, and Tab goes from pin to pin.
 */

type Place = { lat: number; lng: number };
type MapPosition = Place & { zoom: number };
type Size = { width: number; height: number };
type Point = { x: number; y: number };

type MapPin = Place & {
  id: string;
  /** Names it, and is the title of its card. */
  label: string;
  /** In its card. Without it, picking the pin only tells you. */
  content?: React.ReactNode;
  /** Inside the pin, instead of a dot. */
  icon?: React.ReactNode;
  /** Any CSS colour. Default the theme's primary. */
  color?: string;
};

type MapShape = {
  id: string;
  type: "area" | "line";
  /** In order. An area closes itself. A list of lists draws several at once, or holes. */
  points: Place[] | Place[][];
  /** Any CSS colour. Default the theme's primary. */
  color?: string;
  /** How solid an area is, from 0 to 1. Default 0.2. */
  fill?: number;
  /** How thick the line is, in pixels. Default 2, and 0 for none. */
  width?: number;
  dashed?: boolean;
  /** Moves the dashes along, from the first point to the last. */
  moving?: boolean;
  /** Written in the middle. */
  label?: string;
};

type MapTiles = {
  /** With {z}, {x} and {y}, and {r} where sharper ones get "@2x". */
  url: string;
  /** Who made them. Providers ask for this, so it's always shown. */
  attribution: React.ReactNode;
  /** The closest they go. They're stretched beyond it. Default 19. */
  maxZoom?: number;
  /** For the dark theme. Without it the light ones are turned dark. */
  darkUrl?: string;
};

/* -------------------------------------------------------------------------------------------- */
/* Where things are                                                                             */
/* -------------------------------------------------------------------------------------------- */

const TILE = 256;
/** The furthest north and south a square world goes. */
const EDGE = 85.0511;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Where a place is on a flat world that runs from 0 to 1 both ways. */
function toWorld({ lat, lng }: Place): Point {
  const sin = Math.sin((clamp(lat, -EDGE, EDGE) * Math.PI) / 180);
  return {
    x: (lng + 180) / 360,
    y: 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI),
  };
}

function toPlace({ x, y }: Point): Place {
  return {
    lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * clamp(y, 0, 1)))) * 180) / Math.PI,
    lng: (((x % 1) + 1) % 1) * 360 - 180,
  };
}

const scaleAt = (zoom: number) => TILE * 2 ** zoom;

/** The position that shows all the places, with some room around them. */
function fitPlaces(
  places: Place[],
  { width, height }: Size,
  { padding = 48, minZoom = 1, maxZoom = 15 } = {},
): MapPosition {
  if (places.length === 0) return { lat: 20, lng: 0, zoom: minZoom };
  const points = places.map(toWorld);
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const room = (space: number, length: number) =>
    length === 0 ? maxZoom : Math.log2(Math.max(1, space - padding * 2) / (length * TILE));
  return {
    ...toPlace({ x: (left + right) / 2, y: (top + bottom) / 2 }),
    zoom: clamp(Math.min(room(width, right - left), room(height, bottom - top)), minZoom, maxZoom),
  };
}

type PinGroup = { id: string; pins: MapPin[]; at: Point };

/** Gathers pins that would overlap at this zoom. The order you gave decides who's first. */
function groupPins(pins: MapPin[], zoom: number, distance = 40): PinGroup[] {
  const near = distance / scaleAt(zoom);
  const groups: PinGroup[] = [];
  for (const pin of pins) {
    const at = toWorld(pin);
    const group = groups.find((other) => Math.hypot(other.at.x - at.x, other.at.y - at.y) < near);
    if (group) group.pins.push(pin);
    else groups.push({ id: pin.id, pins: [pin], at });
  }
  return groups.map((group) => {
    if (group.pins.length === 1) return group;
    const all = group.pins.map(toWorld);
    const middle = (pick: (point: Point) => number) =>
      all.reduce((sum, point) => sum + pick(point), 0) / all.length;
    return {
      id: `group ${group.pins.map(({ id }) => id).join(" ")}`,
      pins: group.pins,
      at: { x: middle(({ x }) => x), y: middle(({ y }) => y) },
    };
  });
}

type GeoJSONLike = {
  type: string;
  features?: GeoJSONLike[];
  geometry?: GeoJSONLike | null;
  geometries?: GeoJSONLike[];
  coordinates?: unknown;
  id?: string | number;
  properties?: Record<string, unknown> | null;
};

/** Shapes from the areas and lines in some GeoJSON. Its points are left out: those are pins. */
function shapesFromGeoJSON(
  data: GeoJSONLike,
  /** Looks for each, from the feature's own properties. */
  look?: (properties: Record<string, unknown>) => Partial<MapShape>,
): MapShape[] {
  const shapes: MapShape[] = [];
  const path = (line: unknown) => (line as [number, number][]).map(([lng, lat]) => ({ lat, lng }));
  const visit = (item: GeoJSONLike, feature: GeoJSONLike) => {
    for (const inner of item.features ?? []) visit(inner, inner);
    for (const inner of item.geometries ?? []) visit(inner, feature);
    if (item.geometry) visit(item.geometry, feature);
    const lines = item.coordinates as unknown[];
    const read: Record<string, () => Place[][]> = {
      LineString: () => [path(lines)],
      MultiLineString: () => lines.map(path),
      Polygon: () => lines.map(path),
      MultiPolygon: () => (lines as unknown[][]).flatMap((rings) => rings.map(path)),
    };
    const points = read[item.type]?.();
    if (!points) return;
    shapes.push({
      id: `${feature.id ?? "shape"}-${shapes.length}`,
      type: item.type.endsWith("Polygon") ? "area" : "line",
      points,
      ...look?.(feature.properties ?? {}),
    });
  };
  visit(data, data);
  return shapes;
}

const linesOf = ({ points }: MapShape): Place[][] =>
  Array.isArray(points[0]) ? (points as Place[][]) : [points as Place[]];

/* -------------------------------------------------------------------------------------------- */
/* The map                                                                                      */
/* -------------------------------------------------------------------------------------------- */

type MapViewProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** Names the map for screen readers. */
  label: string;
  pins?: MapPin[];
  /** Areas and lines, drawn in this order. */
  shapes?: MapShape[];
  /** Streets, from a provider. Without them nothing is fetched. */
  tiles?: MapTiles;
  /** Where to look. Change it and the map flies there. Default is wherever everything fits. */
  position?: MapPosition;
  /** Runs as it's moved, with where it is now. */
  onPositionChange?: (position: MapPosition) => void;
  /** The picked pin, or null. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (id: string | null) => void;
  /** Runs when the map itself is pressed, with the place, such as to add a pin there. */
  onPress?: (place: Place) => void;
  /** Gathers pins that would overlap into one with a number. Default true. */
  group?: boolean;
  /** "page" lets the page scroll over it. "map" takes every wheel and finger. Default "page". */
  gestures?: "page" | "map";
  /** Default 1. */
  minZoom?: number;
  /** Default 18. */
  maxZoom?: number;
  /** Hides the buttons. Keep another way to zoom for people who can't pinch. */
  hideControls?: boolean;
};

/** Stands in until the real size is known, and on the server. */
const GUESS: Size = { width: 640, height: 400 };

function MapView({
  label,
  pins = [],
  shapes = [],
  tiles,
  position,
  onPositionChange,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  onPress,
  group = true,
  gestures = "page",
  minZoom = 1,
  maxZoom = 18,
  hideControls = false,
  className,
  ...props
}: MapViewProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const box = React.useRef<HTMLElement>(null);
  const [size, setSize] = React.useState<Size | null>(null);
  const help = React.useId();

  React.useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => {
      if (node.clientWidth > 0) setSize({ width: node.clientWidth, height: node.clientHeight });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Until someone moves it, it's wherever was asked for, or where everything fits.
  const [moved, setMoved] = React.useState<MapPosition | null>(null);
  const home =
    position ??
    fitPlaces([...pins, ...shapes.flatMap((shape) => linesOf(shape).flat())], size ?? GUESS, {
      minZoom,
    });
  const now = moved ?? home;

  const latest = React.useRef({ now, size: size ?? GUESS, onPositionChange });
  latest.current = { now, size: size ?? GUESS, onPositionChange };
  const flight = React.useRef<AnimationPlaybackControls | null>(null);
  React.useEffect(() => () => flight.current?.stop(), []);

  const look = React.useCallback(
    (next: MapPosition) => {
      const placed = {
        lat: clamp(next.lat, -EDGE, EDGE),
        lng: next.lng,
        zoom: clamp(next.zoom, minZoom, maxZoom),
      };
      latest.current.now = placed;
      setMoved(placed);
      latest.current.onPositionChange?.(placed);
    },
    [minZoom, maxZoom],
  );

  const fly = React.useCallback(
    (target: MapPosition, seconds?: number) => {
      flight.current?.stop();
      const to = { ...target, zoom: clamp(target.zoom, minZoom, maxZoom) };
      if (reduced) return look(to);
      const from = latest.current.now;
      const start = toWorld(from);
      const end = toWorld(to);
      // The short way round the world.
      if (end.x - start.x > 0.5) end.x -= 1;
      if (start.x - end.x > 0.5) end.x += 1;
      const far = Math.hypot(end.x - start.x, end.y - start.y) * scaleAt(from.zoom);
      flight.current = animate(0, 1, {
        duration: seconds ?? clamp(0.35 + far / 2500, 0.45, 1.2),
        ease: seconds ? "easeOut" : ease.smooth,
        onUpdate: (t) => {
          if (t === 1) return look(to);
          const zoom = from.zoom + (to.zoom - from.zoom) * t;
          // Moving and zooming at once, some spot on the map should hold still.
          const share =
            Math.abs(to.zoom - from.zoom) < 0.01
              ? t
              : (2 ** -zoom - 2 ** -from.zoom) / (2 ** -to.zoom - 2 ** -from.zoom);
          look({
            ...toPlace({
              x: start.x + (end.x - start.x) * share,
              y: start.y + (end.y - start.y) * share,
            }),
            zoom,
          });
        },
      });
    },
    [look, reduced, minZoom, maxZoom],
  );

  // A new position is somewhere to go, not somewhere to be held.
  const asked = position && `${position.lat} ${position.lng} ${position.zoom}`;
  const before = React.useRef(asked);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the numbers change
  React.useEffect(() => {
    if (before.current === asked) return;
    before.current = asked;
    if (position) fly(position);
  }, [asked]);

  /** Moves by this many pixels. */
  const shifted = (from: MapPosition, dx: number, dy: number): MapPosition => {
    const world = toWorld(from);
    const scale = scaleAt(from.zoom);
    return { ...toPlace({ x: world.x + dx / scale, y: world.y + dy / scale }), zoom: from.zoom };
  };

  /** Zooms with one spot held in place, given from the middle of the map. */
  const zoomed = (from: MapPosition, zoom: number, held: Point = { x: 0, y: 0 }): MapPosition => {
    const next = clamp(zoom, minZoom, maxZoom);
    const world = toWorld(from);
    const by = 1 / scaleAt(from.zoom) - 1 / scaleAt(next);
    return { ...toPlace({ x: world.x + held.x * by, y: world.y + held.y * by }), zoom: next };
  };

  const fromMiddle = (clientX: number, clientY: number): Point => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 };
  };

  /* ---- Picking ---- */

  const [ownSelected, setOwnSelected] = React.useState(defaultSelected);
  const selected = selectedProp === undefined ? ownSelected : selectedProp;
  const pick = (id: string | null) => {
    if (selectedProp === undefined) setOwnSelected(id);
    if (id !== selected) onSelectedChange?.(id);
  };

  // Brings the picked pin, and all of its card, into view.
  const card = React.useRef<HTMLDivElement>(null);
  const measured = size !== null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: once for each pick
  React.useEffect(() => {
    const pin = pins.find(({ id }) => id === selected);
    if (!pin || !measured) return;
    const { now: from, size: space } = latest.current;
    const spot = offset(toWorld(pin), from);
    const half = { x: space.width / 2, y: space.height / 2 };
    const wide = Math.min((card.current?.offsetWidth ?? 32) / 2 + 12, half.x);
    const tall = Math.min((card.current?.offsetHeight ?? 0) + 60, space.height - 12);
    const dx = spot.x - clamp(spot.x, -half.x + wide, half.x - wide);
    const dy = spot.y - clamp(spot.y, -half.y + tall, half.y - 12);
    if (dx !== 0 || dy !== 0) fly(shifted(from, dx, dy));
  }, [selected, measured]);

  /* ---- Hands ---- */

  const [hint, setHint] = React.useState<string | null>(null);
  const hintTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(hintTimer.current), []);
  const showHint = (text: string) => {
    setHint(text);
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHint(null), 1200);
  };

  // React can't stop a wheel or a touch from scrolling the page, so these are added by hand.
  const hands = React.useRef({ wheel: (_: WheelEvent) => {}, touch: (_: TouchEvent) => {} });
  const fingers = React.useRef<{ middle: Point; spread: number; count: number } | null>(null);
  const dragged = React.useRef(false);
  hands.current.wheel = (event) => {
    if (gestures === "page" && !event.ctrlKey && !event.metaKey) {
      const mac = /mac|iphone|ipad/i.test(navigator.userAgent);
      return showHint(`Hold ${mac ? "⌘" : "Ctrl"} and scroll to zoom`);
    }
    event.preventDefault();
    flight.current?.stop();
    const { now: from } = latest.current;
    // A wheel turns in lines in some browsers. A pinch on a trackpad comes in small steps.
    const turn = event.deltaY * (event.deltaMode === 1 ? 20 : 1);
    const step = clamp(turn / (event.ctrlKey ? 80 : 250), -0.6, 0.6);
    look(zoomed(from, from.zoom - step, fromMiddle(event.clientX, event.clientY)));
  };
  hands.current.touch = (event) => {
    const touches = [...event.touches];
    const [one, two] = touches;
    if (!one) {
      fingers.current = null;
      return;
    }
    const alone = touches.length === 1;
    if (alone && gestures === "page") {
      fingers.current = null;
      if (event.type === "touchmove") showHint("Use two fingers to move the map");
      return;
    }
    const middle = two
      ? fromMiddle((one.clientX + two.clientX) / 2, (one.clientY + two.clientY) / 2)
      : fromMiddle(one.clientX, one.clientY);
    const spread = two ? Math.hypot(one.clientX - two.clientX, one.clientY - two.clientY) : 1;
    const last = fingers.current;
    fingers.current = { middle, spread, count: touches.length };
    if (event.type !== "touchmove" || !last || last.count !== touches.length) return;
    event.preventDefault();
    flight.current?.stop();
    dragged.current = true;
    const { now: from } = latest.current;
    const along = shifted(from, last.middle.x - middle.x, last.middle.y - middle.y);
    look(zoomed(along, from.zoom + Math.log2(spread / last.spread), middle));
  };
  React.useEffect(() => {
    const node = box.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => hands.current.wheel(event);
    const onTouch = (event: TouchEvent) => {
      if (event.type === "touchstart" && event.touches.length === 1) dragged.current = false;
      hands.current.touch(event);
    };
    const kinds = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    node.addEventListener("wheel", onWheel, { passive: false });
    for (const kind of kinds) node.addEventListener(kind, onTouch, { passive: false });
    return () => {
      node.removeEventListener("wheel", onWheel);
      for (const kind of kinds) node.removeEventListener(kind, onTouch);
    };
  }, []);

  const drag = React.useRef<{ x: number; y: number; at: number; vx: number; vy: number } | null>(
    null,
  );
  const [holding, setHolding] = React.useState(false);
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    flight.current?.stop();
    dragged.current = false;
    drag.current = { x: event.clientX, y: event.clientY, at: event.timeStamp, vx: 0, vy: 0 };
    // Or letting go outside would leave it stuck to the pointer.
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const last = drag.current;
    if (!last) return;
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    if (!dragged.current) {
      if (Math.hypot(dx, dy) < 4) return;
      dragged.current = true;
      setHolding(true);
    }
    const passed = Math.max(1, event.timeStamp - last.at);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp,
      vx: last.vx * 0.6 + (dx / passed) * 0.4,
      vy: last.vy * 0.6 + (dy / passed) * 0.4,
    };
    look(shifted(latest.current.now, -dx, -dy));
  };
  const onPointerEnd = (event: React.PointerEvent) => {
    const last = drag.current;
    drag.current = null;
    setHolding(false);
    if (!last || !dragged.current || event.timeStamp - last.at > 60) return;
    // Let go while moving, and it glides on a little.
    if (!reduced && Math.hypot(last.vx, last.vy) > 0.2) {
      // Never further than a short way, however fast the flick.
      const by = Math.min(180, 160 / Math.hypot(last.vx, last.vy));
      fly(shifted(latest.current.now, -last.vx * by, -last.vy * by), 0.5);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const step = event.shiftKey ? 200 : 80;
    const from = latest.current.now;
    const target = {
      ArrowLeft: () => shifted(from, -step, 0),
      ArrowRight: () => shifted(from, step, 0),
      ArrowUp: () => shifted(from, 0, -step),
      ArrowDown: () => shifted(from, 0, step),
      "+": () => zoomed(from, from.zoom + 1),
      "=": () => zoomed(from, from.zoom + 1),
      "-": () => zoomed(from, from.zoom - 1),
      "0": () => home,
    }[event.key];
    if (!target) return;
    event.preventDefault();
    fly(target(), 0.25);
  };

  /* ---- Drawing ---- */

  const center = toWorld(now);
  const scale = scaleAt(now.zoom);
  /** Pixels from the middle of the map. */
  const offset = (point: Point, from: MapPosition = now): Point => {
    const middle = from === now ? center : toWorld(from);
    let dx = point.x - middle.x;
    // Over the edge of the world is just round the corner.
    if (dx > 0.5) dx -= 1;
    if (dx < -0.5) dx += 1;
    return { x: dx * scaleAt(from.zoom), y: (point.y - middle.y) * scaleAt(from.zoom) };
  };

  // In steps, so groups don't change all the time while zooming. Up close nothing can part them.
  const level = Math.floor(now.zoom * 2) / 2;
  const grouping = group && now.zoom < maxZoom - 0.5;
  const groups = React.useMemo(() => {
    const single = (pin: MapPin) => ({ id: pin.id, pins: [pin], at: toWorld(pin) });
    if (!grouping) return pins.map(single);
    // The picked one stays itself.
    const chosen = pins.filter(({ id }) => id === selected);
    return [
      ...groupPins(
        pins.filter(({ id }) => id !== selected),
        level,
      ),
      ...chosen.map(single),
    ];
  }, [pins, grouping, level, selected]);

  const labels = React.useMemo(
    () =>
      shapes.flatMap((shape) => {
        if (!shape.label) return [];
        const points = linesOf(shape).flat().map(toWorld);
        const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
        const at = { x: middle(points.map(({ x }) => x)), y: middle(points.map(({ y }) => y)) };
        return [{ id: shape.id, text: shape.label, at }];
      }),
    [shapes],
  );

  const move = ({ x, y }: Point) => ({ transform: `translate(${x}px, ${y}px)` });
  const outside = ({ x, y }: Point) =>
    size !== null && (Math.abs(x) > size.width / 2 || Math.abs(y) > size.height / 2);

  return (
    <section
      ref={box}
      aria-label={label}
      data-slot="map"
      className={cn(
        // Clipped, not hidden: a focused pin can't scroll what's inside.
        "relative isolate h-96 w-full overflow-clip rounded-xl border bg-muted text-sm select-none",
        gestures === "map" ? "touch-none" : "touch-pan-x touch-pan-y",
        className,
      )}
      {...props}
    >
      <div
        role="application"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys move it
        tabIndex={0}
        aria-label={`${label}, map`}
        aria-describedby={help}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClick={(event) => {
          if (dragged.current) return;
          if (selected !== null) pick(null);
          else if (onPress) {
            const spot = fromMiddle(event.clientX, event.clientY);
            onPress(toPlace({ x: center.x + spot.x / scale, y: center.y + spot.y / scale }));
          }
        }}
        onDoubleClick={(event) => {
          if (onPress) return;
          const held = fromMiddle(event.clientX, event.clientY);
          fly(zoomed(latest.current.now, now.zoom + (event.shiftKey ? -1 : 1), held), 0.3);
        }}
        className={cn(
          "absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          holding ? "cursor-grabbing" : onPress ? "cursor-crosshair" : "cursor-grab",
        )}
      >
        <span id={help} className="sr-only">
          Use the arrow keys to move, plus and minus to zoom, and zero to see everything.
        </span>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          {tiles && size && <Tiles tiles={tiles} center={center} zoom={now.zoom} size={size} />}
          <div className="absolute top-1/2 left-1/2">
            <Shapes shapes={shapes} center={center} zoom={now.zoom} reduced={reduced} />
            {labels.map(({ id, text, at }) => (
              <span key={id} className="absolute size-0" style={move(offset(at))}>
                <span className="absolute -translate-1/2 text-xs font-medium whitespace-nowrap text-foreground/70 [text-shadow:0_0_3px_var(--background),0_0_3px_var(--background)]">
                  {text}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <ul aria-label={`Places on ${label}`} className="absolute top-1/2 left-1/2 size-0">
        {groups.map(({ id, pins: members, at }) => {
          const spot = offset(at);
          const [pin] = members;
          if (!pin) return null;
          const chosen = pin.id === selected && members.length === 1;
          return (
            <li
              key={id}
              className="absolute size-0"
              // Lower ones in front, as if they stood there.
              style={{ ...move(spot), zIndex: chosen ? 100_000 : Math.round(spot.y) + 50_000 }}
              // Reached with Tab while out of sight: go and see.
              onFocus={(event) => {
                if (outside(spot) && event.target.matches(":focus-visible")) {
                  fly({ ...toPlace(at), zoom: now.zoom });
                }
              }}
            >
              {members.length > 1 ? (
                <Cluster
                  pins={members}
                  reduced={reduced}
                  onOpen={() => {
                    const fitted = fitPlaces(members, latest.current.size, {
                      padding: 72,
                      minZoom,
                      maxZoom,
                    });
                    // Always some closer, or pressing it would seem to do nothing.
                    fly({ ...fitted, zoom: Math.max(fitted.zoom, now.zoom + 1) });
                    box.current?.querySelector<HTMLElement>("[role=application]")?.focus({
                      preventScroll: true,
                    });
                  }}
                />
              ) : (
                <Pin
                  pin={pin}
                  chosen={chosen}
                  reduced={reduced}
                  card={card}
                  onPick={() => pick(chosen ? null : pin.id)}
                  onClose={() => pick(null)}
                />
              )}
            </li>
          );
        })}
      </ul>

      {!hideControls && (
        <div className="absolute top-3 right-3 z-10 grid overflow-hidden rounded-lg border bg-surface text-surface-foreground shadow-sm">
          <Control
            label="Zoom in"
            disabled={now.zoom >= maxZoom}
            onClick={() => fly(zoomed(latest.current.now, now.zoom + 1), 0.3)}
          >
            <path d="M8 3.5v9M3.5 8h9" />
          </Control>
          <Control
            label="Zoom out"
            disabled={now.zoom <= minZoom}
            onClick={() => fly(zoomed(latest.current.now, now.zoom - 1), 0.3)}
          >
            <path d="M3.5 8h9" />
          </Control>
          <Control label="Back to the start" onClick={() => fly(home)}>
            <path d="M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3" />
          </Control>
        </div>
      )}

      {tiles && (
        <div className="absolute right-0 bottom-0 z-10 rounded-tl-md bg-surface/85 px-2 py-0.5 text-[0.6875rem] text-surface-foreground [&_a]:underline-offset-2 [&_a]:hover:underline">
          {tiles.attribution}
        </div>
      )}

      <AnimatePresence>
        {hint && (
          <motion.div
            key="hint"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration.base }}
            className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black/45 p-6 text-center text-base font-medium text-white"
          >
            {hint}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Its parts                                                                                    */
/* -------------------------------------------------------------------------------------------- */

function Control({
  label,
  children,
  ...props
}: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-9 cursor-pointer place-items-center outline-none transition-colors not-first:border-t hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40"
      {...props}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        {children}
      </svg>
    </button>
  );
}

function Pin({
  pin,
  chosen,
  reduced,
  card,
  onPick,
  onClose,
}: {
  pin: MapPin;
  chosen: boolean;
  reduced: boolean;
  card: React.RefObject<HTMLDivElement | null>;
  onPick: () => void;
  onClose: () => void;
}) {
  const button = React.useRef<HTMLButtonElement>(null);
  const title = React.useId();
  const open = chosen && pin.content != null;
  const close = () => {
    onClose();
    button.current?.focus({ preventScroll: true });
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape closes the card from inside it
    <div
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !chosen) return;
        event.stopPropagation();
        close();
      }}
    >
      <motion.button
        ref={button}
        type="button"
        aria-label={pin.label}
        aria-expanded={pin.content != null ? chosen : undefined}
        aria-pressed={pin.content == null ? chosen : undefined}
        onClick={onPick}
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.6 }}
        animate={{ opacity: 1, y: 0, scale: chosen ? 1.2 : 1 }}
        whileHover={reduced || chosen ? undefined : { scale: 1.1 }}
        transition={spring.bouncy}
        style={{ color: pin.color }}
        // Its point is the place.
        className="group/pin absolute -bottom-0.5 -left-4 h-10 w-8 origin-bottom cursor-pointer text-primary outline-none"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 32 40"
          className="absolute inset-0 overflow-visible drop-shadow-md"
        >
          <path
            d="M16 39C16 39 30 25.5 30 15.5A14 14 0 0 0 2 15.5C2 25.5 16 39 16 39Z"
            fill="currentColor"
            className="stroke-surface group-focus-visible/pin:stroke-foreground"
            strokeWidth={2.5}
          />
          {!pin.icon && <circle cx="16" cy="15.5" r="5" className="fill-surface" />}
        </svg>
        {pin.icon && (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-2 grid place-items-center text-white [&>svg]:size-3.5"
          >
            {pin.icon}
          </span>
        )}
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            key="card"
            initial={{ opacity: 0, scale: reduced ? 1 : 0.9, y: reduced ? 0 : 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: duration.fast } }}
            transition={spring.snappy}
            className="absolute bottom-13 -left-28 w-56 origin-bottom"
          >
            {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form */}
            <div
              ref={card}
              role="group"
              aria-labelledby={title}
              data-slot="map-card"
              className="relative rounded-lg border bg-surface p-3 text-surface-foreground shadow-lg select-text"
            >
              <p id={title} className="pr-7 font-semibold">
                {pin.label}
              </p>
              <div className="mt-1 text-muted-foreground">{pin.content}</div>
              <button
                type="button"
                aria-label="Close"
                onClick={close}
                className="absolute top-2 right-2 grid size-6 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  className="size-3.5"
                >
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
              <span className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 border-r border-b bg-surface" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Cluster({
  pins,
  reduced,
  onOpen,
}: {
  pins: MapPin[];
  reduced: boolean;
  onOpen: () => void;
}) {
  return (
    <motion.button
      type="button"
      aria-label={`${pins.length} places: ${pins.map(({ label }) => label).join(", ")}. Zoom in`}
      onClick={onOpen}
      initial={{ opacity: 0, scale: reduced ? 1 : 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={reduced ? undefined : { scale: 1.1 }}
      transition={spring.snappy}
      className="absolute -top-5 -left-5 grid size-10 cursor-pointer place-items-center rounded-full border-2 border-surface bg-primary text-sm font-semibold text-primary-foreground tabular-nums shadow-md ring-4 ring-primary/25 outline-none focus-visible:ring-foreground"
    >
      {pins.length}
    </motion.button>
  );
}

/** How close up shapes are measured. Between this and the real zoom they're only scaled. */
const DRAWN_AT = 12;

const Shapes = React.memo(function Shapes({
  shapes,
  center,
  zoom,
  reduced,
}: {
  shapes: MapShape[];
  center: Point;
  zoom: number;
  reduced: boolean;
}) {
  // Measured from the first point, so the numbers stay small enough to draw exactly.
  const { origin, drawn } = React.useMemo(() => {
    const first = shapes[0] && linesOf(shapes[0])[0]?.[0];
    const origin = first ? toWorld(first) : { x: 0, y: 0 };
    const scale = scaleAt(DRAWN_AT);
    const drawn = shapes.map((shape) => ({
      shape,
      d: linesOf(shape)
        .map((line) => {
          const points = line.map((place) => {
            const { x, y } = toWorld(place);
            return `${((x - origin.x) * scale).toFixed(2)} ${((y - origin.y) * scale).toFixed(2)}`;
          });
          return `M${points.join("L")}${shape.type === "area" ? "Z" : ""}`;
        })
        .join(""),
    }));
    return { origin, drawn };
  }, [shapes]);
  if (drawn.length === 0) return null;

  const scale = scaleAt(zoom);
  const by = 2 ** (zoom - DRAWN_AT);
  return (
    <svg aria-hidden="true" className="absolute size-px overflow-visible">
      <g
        transform={`translate(${(origin.x - center.x) * scale} ${(origin.y - center.y) * scale}) scale(${by})`}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {drawn.map(({ shape, d }) => {
          const { id, type, color = "var(--primary)", fill = 0.2, dashed, moving } = shape;
          // As thick as asked, however close.
          const width = (shape.width ?? 2) / by;
          const flowing = moving && !reduced;
          return (
            <path
              key={id}
              d={d}
              fill={type === "area" ? color : "none"}
              fillOpacity={fill}
              fillRule="evenodd"
              stroke={width > 0 ? color : "none"}
              strokeWidth={width}
              strokeDasharray={dashed || moving ? `${6 / by} ${8 / by}` : undefined}
            >
              {flowing && (
                <animate
                  attributeName="stroke-dashoffset"
                  from={14 / by}
                  to={0}
                  dur="0.9s"
                  repeatCount="indefinite"
                />
              )}
            </path>
          );
        })}
      </g>
    </svg>
  );
});

function Tiles({
  tiles: { url, darkUrl, maxZoom = 19 },
  center,
  zoom,
  size,
}: {
  tiles: MapTiles;
  center: Point;
  zoom: number;
  size: Size;
}) {
  const sharp = window.devicePixelRatio > 1;
  const near = clamp(Math.round(zoom), 0, maxZoom);
  // A few large ones underneath, so there's something to see while the others come.
  const levels = near > 3 ? [near - 3, near] : [near];
  const layer = (source: string, className?: string) => (
    <div className={cn("absolute top-1/2 left-1/2", className)}>
      {levels.flatMap((level) => {
        const count = 2 ** level;
        const side = scaleAt(zoom) / count;
        const left = center.x * count;
        const top = center.y * count;
        const across = size.width / 2 / side;
        const down = size.height / 2 / side;
        const found: React.ReactNode[] = [];
        for (let y = Math.floor(top - down); y <= Math.floor(top + down); y++) {
          if (y < 0 || y >= count) continue;
          for (let x = Math.floor(left - across); x <= Math.floor(left + across); x++) {
            const address = source
              .replace("{z}", String(level))
              .replace("{x}", String(((x % count) + count) % count))
              .replace("{y}", String(y))
              .replace("{r}", sharp ? "@2x" : "");
            found.push(
              <TileImage
                key={`${level}/${x}/${y}`}
                src={address}
                style={{
                  // A hair larger, or thin lines show between them.
                  width: side + 0.5,
                  height: side + 0.5,
                  transform: `translate(${(x - left) * side}px, ${(y - top) * side}px)`,
                }}
              />,
            );
          }
        }
        return found;
      })}
    </div>
  );
  if (darkUrl) {
    return (
      <>
        {layer(url, "dark:hidden")}
        {layer(darkUrl, "hidden dark:block")}
      </>
    );
  }
  return layer(url, "dark:brightness-90 dark:contrast-90 dark:hue-rotate-180 dark:invert");
}

function TileImage({ src, style }: { src: string; style: React.CSSProperties }) {
  const [loaded, setLoaded] = React.useState(false);
  return (
    // biome-ignore lint/performance/noImgElement: tiles are already the right size
    <img
      src={src}
      alt=""
      loading="lazy"
      draggable={false}
      onLoad={() => setLoaded(true)}
      style={style}
      className={cn(
        "absolute max-w-none origin-top-left transition-opacity duration-(--duration-base)",
        !loaded && "opacity-0",
      )}
    />
  );
}

export {
  fitPlaces,
  groupPins,
  type MapPin,
  type MapPosition,
  type MapShape,
  type MapTiles,
  MapView,
  type MapViewProps,
  type Place,
  shapesFromGeoJSON,
};
