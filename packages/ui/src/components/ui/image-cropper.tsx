"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotionConfig,
} from "motion/react";
import * as React from "react";
import { Slider } from "@/components/ui/slider";
import { duration, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Crops a picture to a fixed shape: drag to move it, and scroll, pinch or use the slider to
 * zoom.
 *
 *   <ImageCropper src={file} aspect={1} shape="round" onCropChange={setArea} />
 *   const blob = await cropImage(src, area, { width: 256, height: 256 });
 *
 * The picture always covers the frame: drag past an edge and it stretches, then springs
 * back on release. A rule-of-thirds grid shows while it moves. Arrow keys move it (Shift for
 * bigger steps), + and − zoom, and 0 resets. `onCropChange` reports the area in the
 * picture's own pixels, which `cropImage` turns into a Blob of any size, ready to upload.
 */

type CropArea = { x: number; y: number; width: number; height: number };

type ImageCropperProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  /** The picture: a URL, or a File or Blob such as one from a file input. */
  src: string | Blob;
  /** Width over height of the crop, e.g. 1 for a square or 16 / 9 for a cover. Default 1. */
  aspect?: number;
  /** A round frame, for avatars. The area reported is still the square around it. */
  shape?: "rect" | "round";
  /** The largest zoom, as a multiple of the smallest. Default 4. */
  maxZoom?: number;
  /** Called as the crop changes, with the area in the picture's pixels. */
  onCropChange?: (area: CropArea) => void;
  /** Names the crop area for screen readers. Default "Crop picture". */
  label?: string;
  /** Show the zoom slider and reset button. Default true. */
  controls?: boolean;
};

const PADDING = 24;

/** Past an edge, the picture moves a third as far as the pointer, then springs back. */
function rubberBand(value: number, limit: number) {
  if (value > limit) return limit + (value - limit) / 3;
  if (value < -limit) return -limit + (value + limit) / 3;
  return value;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** An object URL for a File or Blob, revoked when it changes; a string passes through. */
function useObjectUrl(src: string | Blob) {
  const [url, setUrl] = React.useState(typeof src === "string" ? src : "");
  React.useEffect(() => {
    if (typeof src === "string") {
      setUrl(src);
      return;
    }
    const next = URL.createObjectURL(src);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [src]);
  return url;
}

/** A point on the page, measured from the centre of an element. */
function fromCentre(element: HTMLElement | null, clientX: number, clientY: number) {
  const rect = element?.getBoundingClientRect();
  if (!rect) return { x: 0, y: 0 };
  return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 };
}

function ImageCropper({
  src,
  aspect = 1,
  shape = "rect",
  maxZoom = 4,
  onCropChange,
  label = "Crop picture",
  controls = true,
  className,
  ...props
}: ImageCropperProps) {
  const reduced = useReducedMotionConfig();
  const url = useObjectUrl(src);
  const area = React.useRef<HTMLDivElement>(null);
  const image = React.useRef<HTMLImageElement>(null);
  const [box, setBox] = React.useState({ width: 0, height: 0 });
  const [natural, setNatural] = React.useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoomState] = React.useState(1);
  const [moving, setMoving] = React.useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const hint = React.useId();
  const onCropRef = React.useRef(onCropChange);
  onCropRef.current = onCropChange;

  React.useEffect(() => {
    const element = area.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setBox({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // The frame: the largest box of the right shape that fits with some room around it.
  const room = {
    width: Math.max(0, box.width - PADDING * 2),
    height: Math.max(0, box.height - PADDING * 2),
  };
  const frame =
    room.width / room.height > aspect
      ? { width: room.height * aspect, height: room.height }
      : { width: room.width, height: room.width / aspect };
  // At zoom 1 the picture just covers the frame.
  const base = natural ? Math.max(frame.width / natural.width, frame.height / natural.height) : 1;
  const shown = natural ? { width: natural.width * base, height: natural.height * base } : null;

  /** How far the picture's centre can move from the frame's at a zoom, before a gap shows. */
  const shownWidth = shown?.width ?? 0;
  const shownHeight = shown?.height ?? 0;
  const limits = React.useCallback(
    (atZoom: number) => ({
      x: Math.max(0, (shownWidth * atZoom - frame.width) / 2),
      y: Math.max(0, (shownHeight * atZoom - frame.height) / 2),
    }),
    [shownWidth, shownHeight, frame.width, frame.height],
  );

  const report = React.useCallback(() => {
    if (!natural || !frame.width) return;
    const s = base * scale.get();
    const width = frame.width / s;
    const height = frame.height / s;
    onCropRef.current?.({
      x: Math.round(natural.width / 2 - (frame.width / 2 + x.get()) / s),
      y: Math.round(natural.height / 2 - (frame.height / 2 + y.get()) / s),
      width: Math.round(width),
      height: Math.round(height),
    });
  }, [natural, base, frame.width, frame.height, scale, x, y]);

  // Report as the picture moves, at most once a frame.
  React.useEffect(() => {
    let frameId = 0;
    const schedule = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(report);
    };
    schedule();
    const stops = [
      x.on("change", schedule),
      y.on("change", schedule),
      scale.on("change", schedule),
    ];
    return () => {
      cancelAnimationFrame(frameId);
      for (const stop of stops) stop();
    };
  }, [report, x, y, scale]);

  /** Springs the picture back inside the frame. */
  const settle = React.useCallback(
    (velocity?: { x: number; y: number }) => {
      const limit = limits(scale.get());
      const options = reduced ? { duration: 0 } : spring.smooth;
      animate(x, clamp(x.get(), -limit.x, limit.x), { ...options, velocity: velocity?.x });
      animate(y, clamp(y.get(), -limit.y, limit.y), { ...options, velocity: velocity?.y });
    },
    [limits, reduced, scale, x, y],
  );

  // A new frame size or picture: keep the picture inside.
  React.useEffect(() => {
    const limit = limits(scale.get());
    x.set(clamp(x.get(), -limit.x, limit.x));
    y.set(clamp(y.get(), -limit.y, limit.y));
  }, [limits, scale, x, y]);

  // A new picture starts centred and zoomed out.
  React.useEffect(() => {
    if (!url) return;
    // A picture already loaded, such as one rendered on the server, fires no load event here.
    const element = image.current;
    setNatural(
      element?.complete && element.naturalWidth
        ? { width: element.naturalWidth, height: element.naturalHeight }
        : null,
    );
    x.set(0);
    y.set(0);
    scale.set(1);
    setZoomState(1);
  }, [url, x, y, scale]);

  /** Zooms to a level, keeping the point `around` (from the frame's centre) in place. */
  const zoomTo = React.useCallback(
    (next: number, around = { x: 0, y: 0 }, smooth = false) => {
      const to = clamp(next, 1, maxZoom);
      const from = scale.get();
      const ratio = to / from;
      const limit = limits(to);
      const targetX = clamp(around.x - (around.x - x.get()) * ratio, -limit.x, limit.x);
      const targetY = clamp(around.y - (around.y - y.get()) * ratio, -limit.y, limit.y);
      setZoomState(to);
      if (smooth && !reduced) {
        animate(scale, to, spring.snappy);
        animate(x, targetX, spring.snappy);
        animate(y, targetY, spring.snappy);
      } else {
        scale.set(to);
        x.set(targetX);
        y.set(targetY);
      }
    },
    [limits, maxZoom, reduced, scale, x, y],
  );

  // Wheel and trackpad pinch zoom; added by hand so the page doesn't scroll as well.
  React.useEffect(() => {
    const element = area.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      // Trackpad pinches arrive as wheel events with ctrlKey, in smaller steps.
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.002));
      zoomTo(scale.get() * factor, fromCentre(element, event.clientX, event.clientY));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoomTo, scale]);

  // Dragging with one pointer moves; two pointers pinch to zoom.
  const pointers = React.useRef(new Map<number, { x: number; y: number }>());
  const gesture = React.useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    distance: number;
    zoom: number;
    last: { x: number; y: number; time: number };
    velocity: { x: number; y: number };
  } | null>(null);

  const beginGesture = () => {
    const points = [...pointers.current.values()];
    const mid = points.reduce(
      (sum, point) => ({ x: sum.x + point.x / points.length, y: sum.y + point.y / points.length }),
      { x: 0, y: 0 },
    );
    const [first, second] = points;
    gesture.current = {
      startX: mid.x,
      startY: mid.y,
      originX: x.get(),
      originY: y.get(),
      distance: first && second ? Math.hypot(first.x - second.x, first.y - second.y) : 0,
      zoom: scale.get(),
      last: { x: mid.x, y: mid.y, time: performance.now() },
      velocity: { x: 0, y: 0 },
    };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!natural || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    x.stop();
    y.stop();
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    beginGesture();
    setMoving(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    const mid = points.reduce(
      (sum, point) => ({ x: sum.x + point.x / points.length, y: sum.y + point.y / points.length }),
      { x: 0, y: 0 },
    );
    const g = gesture.current;
    const [first, second] = points;
    if (first && second && g.distance > 0) {
      const ratio = Math.hypot(first.x - second.x, first.y - second.y) / g.distance;
      zoomTo(g.zoom * ratio, fromCentre(area.current, mid.x, mid.y));
    }
    const limit = limits(scale.get());
    const now = performance.now();
    const elapsed = Math.max(1, now - g.last.time);
    g.velocity = {
      x: ((mid.x - g.last.x) / elapsed) * 1000,
      y: ((mid.y - g.last.y) / elapsed) * 1000,
    };
    g.last = { x: mid.x, y: mid.y, time: now };
    if (!(first && second)) {
      x.set(rubberBand(g.originX + mid.x - g.startX, limit.x));
      y.set(rubberBand(g.originY + mid.y - g.startY, limit.y));
    }
  };

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    if (pointers.current.size > 0) {
      // One finger lifted from a pinch: carry on moving with the other.
      beginGesture();
      return;
    }
    const velocity = gesture.current?.velocity;
    gesture.current = null;
    setMoving(false);
    settle(velocity);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 40 : 10;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      const limit = limits(scale.get());
      // The arrow says which way to look, so the picture moves the other way.
      const options = reduced ? { duration: 0 } : spring.snappy;
      animate(x, clamp(x.get() + move[0], -limit.x, limit.x), options);
      animate(y, clamp(y.get() + move[1], -limit.y, limit.y), options);
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomTo(scale.get() * 1.15, undefined, true);
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      zoomTo(scale.get() / 1.15, undefined, true);
    } else if (event.key === "0") {
      event.preventDefault();
      reset();
    }
  };

  const reset = () => {
    setZoomState(1);
    const options = reduced ? { duration: 0 } : spring.smooth;
    animate(scale, 1, options);
    animate(x, 0, options);
    animate(y, 0, options);
  };

  const round = shape === "round";

  return (
    <div data-slot="image-cropper" className={cn("grid gap-3", className)} {...props}>
      {/* biome-ignore lint/a11y/useSemanticElements: a custom drag-and-zoom surface, not a fieldset */}
      <div
        ref={area}
        role="group"
        aria-label={label}
        aria-describedby={hint}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it takes arrow keys and + and − to move and zoom
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        className={cn(
          "relative aspect-[4/3] w-full touch-none overflow-hidden rounded-lg bg-muted outline-none select-none",
          "focus-visible:ring-3 focus-visible:ring-ring/40",
          natural && (moving ? "cursor-grabbing" : "cursor-grab"),
        )}
      >
        <span id={hint} className="sr-only">
          Drag to move the picture, and scroll or pinch to zoom. Arrow keys move it, plus and minus
          zoom, and 0 resets.
        </span>
        {url && (
          // biome-ignore lint/performance/noImgElement: framework-agnostic, and the cropper moves it directly
          <motion.img
            ref={image}
            src={url}
            alt=""
            draggable={false}
            onLoad={(event) =>
              setNatural({
                width: event.currentTarget.naturalWidth,
                height: event.currentTarget.naturalHeight,
              })
            }
            initial={false}
            animate={{ opacity: natural ? 1 : 0 }}
            transition={{ duration: duration.base }}
            style={{
              x,
              y,
              scale,
              width: shown?.width,
              height: shown?.height,
              // Centred by its own size, as its transform belongs to x, y and scale.
              left: `calc(50% - ${(shown?.width ?? 0) / 2}px)`,
              top: `calc(50% - ${(shown?.height ?? 0) / 2}px)`,
              maxWidth: "none",
            }}
            className="pointer-events-none absolute"
          />
        )}
        {!natural && (
          <span aria-hidden="true" className="absolute inset-0 animate-pulse bg-muted" />
        )}
        {frame.width > 0 && (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 overflow-hidden",
              // The shade outside the frame is the frame's own huge shadow.
              "shadow-[0_0_0_9999px_rgb(0_0_0/0.55)] ring-2 ring-white/85",
              round ? "rounded-full" : "rounded-md",
            )}
            style={{ width: frame.width, height: frame.height }}
          >
            <AnimatePresence>
              {moving && (
                <motion.div
                  key="grid"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: duration.fast }}
                  className="absolute inset-0"
                >
                  {[1, 2].map((third) => (
                    <React.Fragment key={third}>
                      <span
                        className="absolute inset-y-0 w-px bg-white/45"
                        style={{ left: `${(third * 100) / 3}%` }}
                      />
                      <span
                        className="absolute inset-x-0 h-px bg-white/45"
                        style={{ top: `${(third * 100) / 3}%` }}
                      />
                    </React.Fragment>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {controls && (
        <div className="flex items-center gap-3">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="size-4 shrink-0 text-muted-foreground"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5M8 11h6" />
          </svg>
          <Slider
            aria-label="Zoom"
            min={1}
            max={maxZoom}
            step={0.01}
            value={[zoom]}
            disabled={!natural}
            formatValue={(value) => `${Math.round(value * 100)}%`}
            onValueChange={([value]) => value !== undefined && zoomTo(value)}
            className="flex-1"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="size-4 shrink-0 text-muted-foreground"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5M8 11h6M11 8v6" />
          </svg>
          <button
            type="button"
            onClick={reset}
            disabled={!natural}
            className="ml-1 h-8 rounded-md px-2.5 text-sm text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Draws the cropped area of a picture at a size of your choosing, as a Blob to upload or
 * show. The picture must be same-origin, or served with CORS, for its pixels to be read.
 */
async function cropImage(
  src: string | Blob,
  area: CropArea,
  {
    width = area.width,
    height = area.height,
    type = "image/png",
    quality,
  }: { width?: number; height?: number; type?: string; quality?: number } = {},
) {
  const url = typeof src === "string" ? src : URL.createObjectURL(src);
  try {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas isn't available");
    context.imageSmoothingQuality = "high";
    context.drawImage(
      image,
      area.x,
      area.y,
      area.width,
      area.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Couldn't crop"))),
        type,
        quality,
      ),
    );
  } finally {
    if (typeof src !== "string") URL.revokeObjectURL(url);
  }
}

export { type CropArea, cropImage, ImageCropper, type ImageCropperProps };
