"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Pick a colour by eye, by hex, or from a set of swatches.
 *
 *   <ColorPicker label="Brand colour" value={colour} onValueChange={setColour} />
 *   <ColorPickerPanel value={colour} onValueChange={setColour} alpha swatches={brand} />
 *
 * ColorPicker is a swatch button that opens the panel in a popover; ColorPickerPanel is the
 * panel on its own, to sit inline. Drag in the square to set saturation and brightness, then
 * pick a hue below it, and with `alpha`, an opacity. Every part works from the keyboard: the
 * square and sliders move with the arrow keys (Shift for bigger steps). Type a hex and it's
 * used once it's whole. Where the browser has an eyedropper, a button picks a colour from
 * anywhere on screen. The value is always lowercase hex: "#rrggbb", or "#rrggbbaa" while the
 * opacity is below 100%.
 */

type Hsva = { h: number; s: number; v: number; a: number };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function hexToRgba(hex: string) {
  let clean = hex.trim().replace(/^#/, "").toLowerCase();
  if (!/^([\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/.test(clean)) return null;
  if (clean.length <= 4) clean = [...clean].map((c) => c + c).join("");
  const n = (i: number) => Number.parseInt(clean.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: clean.length === 8 ? n(6) / 255 : 1 };
}

function rgbToHsv(r: number, g: number, b: number) {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const d = max - Math.min(rr, gg, bb);
  let h = 0;
  if (d) {
    if (max === rr) h = ((gg - bb) / d) % 6;
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

function hsvToRgb({ h, s, v }: Hsva) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
  };
  return { r: f(5), g: f(3), b: f(1) };
}

function toHex(color: Hsva, alpha: boolean) {
  const { r, g, b } = hsvToRgb(color);
  const byte = (n: number) => n.toString(16).padStart(2, "0");
  const a = alpha && color.a < 1 ? byte(Math.round(color.a * 255)) : "";
  return `#${byte(r)}${byte(g)}${byte(b)}${a}`;
}

function fromHex(hex: string, previousHue = 0): Hsva | null {
  const rgba = hexToRgba(hex);
  if (!rgba) return null;
  const hsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
  // Greys have no hue; keep the last one so the hue slider doesn't jump to red.
  return { ...hsv, h: hsv.s === 0 ? previousHue : hsv.h, a: rgba.a };
}

/** Follows the value, but keeps hue and saturation through greys and blacks. */
function useColor(value: string, onChange: (hex: string) => void, alpha: boolean) {
  const [color, setColor] = React.useState<Hsva>(
    () => fromHex(value) ?? { h: 0, s: 0, v: 0, a: 1 },
  );
  const last = React.useRef(toHex(color, alpha));
  if (value.toLowerCase() !== last.current) {
    const next = fromHex(value, color.h);
    if (next) {
      last.current = value.toLowerCase();
      setColor(next);
    }
  }
  const update = (patch: Partial<Hsva>) => {
    const next = { ...color, ...patch };
    setColor(next);
    const hex = toHex(next, alpha);
    if (hex !== last.current) {
      last.current = hex;
      onChange(hex);
    }
  };
  return [color, update] as const;
}

/** Drags with a pointer, reporting where it is within the element as 0–1 on each axis. */
function usePointerPosition(onMove: (x: number, y: number) => void) {
  const [dragging, setDragging] = React.useState(false);
  const report = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onMove(
      clamp01((event.clientX - box.left) / box.width),
      clamp01((event.clientY - box.top) / box.height),
    );
  };
  return {
    dragging,
    handlers: {
      onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.focus();
        setDragging(true);
        report(event);
      },
      onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) report(event);
      },
      onPointerUp: () => setDragging(false),
      onPointerCancel: () => setDragging(false),
    },
  };
}

function Thumb({
  dragging,
  color,
  className,
  style,
}: {
  dragging: boolean;
  color: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const reduced = useReducedMotionConfig();
  return (
    <motion.span
      aria-hidden="true"
      animate={{ scale: dragging && !reduced ? 1.25 : 1 }}
      transition={spring.snappy}
      style={{ backgroundColor: color, ...style }}
      className={cn(
        "pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.2),0_2px_4px_rgb(0_0_0/0.25)]",
        className,
      )}
    />
  );
}

const checker =
  "bg-[conic-gradient(#d4d4d8_25%,#fff_0_50%,#d4d4d8_0_75%,#fff_0)] bg-[length:10px_10px]";

/** A horizontal slider over a gradient: hue or opacity. */
function Track({
  label,
  value,
  max,
  step,
  valueText,
  background,
  thumbColor,
  checkered,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  step: number;
  valueText: string;
  background: string;
  thumbColor: string;
  checkered?: boolean;
  onChange: (value: number) => void;
}) {
  const { dragging, handlers } = usePointerPosition((x) => onChange(x * max));
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-valuetext={valueText}
      aria-orientation="horizontal"
      onKeyDown={(event) => {
        const big = event.shiftKey ? 10 : 1;
        const keys: Record<string, number> = {
          ArrowRight: value + step * big,
          ArrowUp: value + step * big,
          ArrowLeft: value - step * big,
          ArrowDown: value - step * big,
          Home: 0,
          End: max,
          PageUp: value + step * 10,
          PageDown: value - step * 10,
        };
        const next = keys[event.key];
        if (next === undefined) return;
        event.preventDefault();
        onChange(Math.min(max, Math.max(0, next)));
      }}
      {...handlers}
      className={cn(
        "relative h-3 cursor-pointer touch-none rounded-full outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        checkered && checker,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]"
        style={{ background }}
      />
      <Thumb
        dragging={dragging}
        color={thumbColor}
        style={{ left: `${(value / max) * 100}%`, top: "50%" }}
      />
    </div>
  );
}

function Pipette() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d="m2 22 1-1h3l9-9" />
      <path d="M3 21v-3l9-9" />
      <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
    </svg>
  );
}

type EyeDropperConstructor = new () => { open: () => Promise<{ sRGBHex: string }> };

type ColorPickerPanelProps = {
  value: string;
  onValueChange: (value: string) => void;
  /** Adds an opacity slider, and two more hex digits once it's below 100%. */
  alpha?: boolean;
  /** Preset colours to pick from, as hex. */
  swatches?: string[];
  className?: string;
};

function ColorPickerPanel({
  value,
  onValueChange,
  alpha = false,
  swatches,
  className,
}: ColorPickerPanelProps) {
  const [color, update] = useColor(value, onValueChange, alpha);
  const reduced = useReducedMotionConfig();
  const hex = toHex(color, alpha);
  const opaque = toHex({ ...color, a: 1 }, false);
  const pure = toHex({ h: color.h, s: 1, v: 1, a: 1 }, false);
  const area = usePointerPosition((x, y) => update({ s: x, v: 1 - y }));

  const [draft, setDraft] = React.useState(hex);
  const [editing, setEditing] = React.useState(false);
  if (!editing && draft !== hex) setDraft(hex);

  const [eyeDropper, setEyeDropper] = React.useState<EyeDropperConstructor | null>(null);
  React.useEffect(() => {
    const ctor = (window as unknown as { EyeDropper?: EyeDropperConstructor }).EyeDropper;
    if (ctor) setEyeDropper(() => ctor);
  }, []);

  const percent = (n: number) => `${Math.round(n * 100)}%`;

  return (
    <div data-slot="color-picker-panel" className={cn("grid w-60 gap-3", className)}>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(color.s * 100)}
        aria-valuetext={`Saturation ${percent(color.s)}, brightness ${percent(color.v)}`}
        onKeyDown={(event) => {
          const by = event.shiftKey ? 0.1 : 0.01;
          const keys: Record<string, Partial<Hsva>> = {
            ArrowRight: { s: clamp01(color.s + by) },
            ArrowLeft: { s: clamp01(color.s - by) },
            ArrowUp: { v: clamp01(color.v + by) },
            ArrowDown: { v: clamp01(color.v - by) },
          };
          const patch = keys[event.key];
          if (!patch) return;
          event.preventDefault();
          update(patch);
        }}
        {...area.handlers}
        style={{ backgroundColor: pure }}
        className={cn(
          "relative h-40 cursor-crosshair touch-none rounded-lg outline-none",
          "bg-[linear-gradient(to_top,#000,transparent),linear-gradient(to_right,#fff,transparent)]",
          "shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        <Thumb
          dragging={area.dragging}
          color={opaque}
          style={{ left: `${color.s * 100}%`, top: `${(1 - color.v) * 100}%` }}
        />
      </div>

      <div className="flex items-center gap-3">
        <div className="grid flex-1 gap-2.5">
          <Track
            label="Hue"
            value={color.h}
            max={360}
            step={1}
            valueText={`${Math.round(color.h)} degrees`}
            background="linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)"
            thumbColor={pure}
            onChange={(h) => update({ h })}
          />
          {alpha && (
            <Track
              label="Opacity"
              value={color.a * 100}
              max={100}
              step={1}
              valueText={percent(color.a)}
              background={`linear-gradient(to right,transparent,${opaque})`}
              thumbColor={hex}
              checkered
              onChange={(a) => update({ a: Math.round(a) / 100 })}
            />
          )}
        </div>
        {eyeDropper && (
          <button
            type="button"
            aria-label="Pick a colour from the screen"
            onClick={async () => {
              try {
                const result = await new eyeDropper().open();
                const next = fromHex(result.sRGBHex, color.h);
                if (next) update({ ...next, a: color.a });
              } catch {
                // Cancelled with Escape.
              }
            }}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border text-muted-foreground transition-colors duration-(--duration-fast) outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Pipette />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            "relative size-8 shrink-0 overflow-hidden rounded-md shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]",
            checker,
          )}
        >
          <span className="absolute inset-0" style={{ backgroundColor: hex }} />
        </span>
        <label className="flex h-8 flex-1 items-center gap-1 rounded-md border border-input bg-background px-2 font-mono text-sm focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/25">
          <span aria-hidden="true" className="text-muted-foreground">
            #
          </span>
          <input
            aria-label="Hex colour"
            value={draft.replace(/^#/, "")}
            spellCheck={false}
            autoComplete="off"
            maxLength={alpha ? 8 : 6}
            onFocus={() => setEditing(true)}
            onChange={(event) => {
              const text = event.target.value.replace(/[^\da-f]/gi, "");
              setDraft(`#${text}`);
              // Use it as soon as it's a whole colour.
              if (text.length === 6 || (alpha && text.length === 8)) {
                const next = fromHex(text, color.h);
                if (next) update(alpha ? next : { ...next, a: 1 });
              }
            }}
            onBlur={() => {
              setEditing(false);
              const next = fromHex(draft, color.h);
              if (next && draft.length > 1) update(alpha ? next : { ...next, a: 1 });
              setDraft(toHex(color, alpha));
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            className="min-w-0 flex-1 bg-transparent uppercase outline-none"
          />
        </label>
      </div>

      {swatches && swatches.length > 0 && (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset brings a border and legend
        <div role="group" aria-label="Swatches" className="grid grid-cols-10 gap-1">
          {swatches.map((swatch) => {
            const selected = swatch.toLowerCase() === hex;
            return (
              <motion.button
                key={swatch}
                type="button"
                aria-label={swatch}
                aria-pressed={selected}
                onClick={() => {
                  const next = fromHex(swatch, color.h);
                  if (next) update(next);
                }}
                whileHover={reduced ? undefined : { scale: 1.12 }}
                whileTap={reduced ? undefined : { scale: 0.9 }}
                transition={spring.snappy}
                style={{ backgroundColor: swatch }}
                className={cn(
                  // Ten to a row, each filling its share of the panel's width.
                  "aspect-square w-full cursor-pointer rounded-md shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] outline-none",
                  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  selected && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
                )}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

type ColorPickerProps = Omit<ColorPickerPanelProps, "value" | "onValueChange"> & {
  /** Names the button for screen readers, alongside the colour. */
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  /** Sends the colour with a form. */
  name?: string;
  id?: string;
};

function ColorPicker({
  label,
  value: valueProp,
  defaultValue = "#3b82f6",
  onValueChange,
  disabled = false,
  name,
  id,
  className,
  ...panel
}: ColorPickerProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const set = (next: string) => {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-label={`${label}: ${value}`}
          data-slot="color-picker"
          className={cn(
            "inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-input bg-background pr-3 pl-1.5 font-mono text-sm uppercase shadow-xs outline-none",
            "transition-[border-color,box-shadow] duration-(--duration-fast) hover:border-ring/60",
            "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25",
            "disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <span
            className={cn(
              "relative size-7 overflow-hidden rounded shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]",
              checker,
            )}
          >
            <span
              className="absolute inset-0 transition-[background-color] duration-(--duration-base)"
              style={{ backgroundColor: value }}
            />
          </span>
          {value}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-3">
        <ColorPickerPanel value={value} onValueChange={set} {...panel} />
      </PopoverContent>
      {name && <input type="hidden" name={name} value={value} />}
    </Popover>
  );
}

export { ColorPicker, ColorPickerPanel, type ColorPickerPanelProps, type ColorPickerProps };
