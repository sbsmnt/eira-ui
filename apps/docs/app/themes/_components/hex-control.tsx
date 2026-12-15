"use client";

import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import { cn } from "@eira/ui/lib/utils";
import { hexToOklch, oklchToHex } from "@eira/ui/theme/color";
import { brandLimits } from "@eira/ui/theme/generate";
import { useEffect, useRef, useState } from "react";

export type BrandColour = { hue: number; chroma: number; lightness: number };

// The generator's limits, shared with the sliders, so a typed colour lands on them.
const { lightness: LIGHTNESS, chroma: CHROMA } = brandLimits;

const clamp = (value: number, [min, max]: readonly [number, number]) =>
  Math.min(max, Math.max(min, value));
// Enough precision that the colour round-trips to the same hex, without long URLs.
const round = (value: number, digits: number) => Number(value.toFixed(digits));

const SIX_DIGITS = /^#?[\da-f]{6}$/i;

/**
 * A hex field for the brand colour. It shows the current primary as hex, and typing or picking a
 * colour sets hue, colourfulness and lightness. Every sRGB colour fits except near-black and pure
 * white, which move to the closest one the theme supports, and the field says so.
 */
export function HexColorControl({
  value,
  onChange,
}: {
  value: BrandColour;
  onChange: (next: BrandColour) => void;
}) {
  const current = oklchToHex({ l: value.lightness, c: value.chroma, h: value.hue });
  const [draft, setDraft] = useState(current);
  const [invalid, setInvalid] = useState(false);
  /** The hex the last typed colour was moved to, when it didn't fit the ranges. */
  const [adjustedTo, setAdjustedTo] = useState<string | null>(null);
  const focused = useRef(false);

  // Follow the sliders and presets, except while someone is typing here.
  useEffect(() => {
    if (focused.current) return;
    setDraft(current);
    setInvalid(false);
  }, [current]);

  function apply(text: string) {
    const color = hexToOklch(text);
    if (!color) return false;
    const next = {
      // Greys have no hue of their own: keep the current one, which still tints the neutrals.
      hue: color.c < 0.002 ? value.hue : round(color.h, 2),
      chroma: round(clamp(color.c, CHROMA), 4),
      lightness: round(clamp(color.l, LIGHTNESS), 4),
    };
    const result = oklchToHex({ l: next.lightness, c: next.chroma, h: next.hue });
    const fits = clamp(color.l, LIGHTNESS) === color.l && clamp(color.c, CHROMA) === color.c;
    setAdjustedTo(fits ? null : result);
    setInvalid(false);
    onChange(next);
    return result;
  }

  function commit() {
    const result = apply(draft);
    if (result) setDraft(result);
    else setInvalid(true);
  }

  const showAdjusted = adjustedTo !== null && adjustedTo === current;

  return (
    <Field invalid={invalid}>
      <FieldLabel>Brand colour</FieldLabel>
      <Input
        size="sm"
        value={draft}
        spellCheck={false}
        autoComplete="off"
        placeholder="#3b82f6"
        className="font-mono uppercase placeholder:normal-case"
        onFocus={() => {
          focused.current = true;
        }}
        onBlur={() => {
          focused.current = false;
          commit();
        }}
        onChange={(event) => {
          const text = event.target.value;
          setDraft(text);
          setInvalid(false);
          // Apply as soon as it's a full #rrggbb; #rgb waits for Enter or blur, since it's also
          // the start of a longer code.
          if (SIX_DIGITS.test(text.trim())) apply(text);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") {
            setDraft(current);
            setInvalid(false);
          }
        }}
        endIcon={
          <input
            type="color"
            aria-label="Pick the brand colour"
            value={current}
            onChange={(event) => {
              const result = apply(event.target.value);
              if (result) setDraft(result);
            }}
            className={cn(
              "pointer-events-auto block size-5 cursor-pointer appearance-none rounded-sm border-0 bg-transparent p-0",
              "[&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-black/10",
              "[&::-moz-color-swatch]:rounded-sm [&::-moz-color-swatch]:border-black/10",
              "outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          />
        }
      />
      <FieldDescription>
        {showAdjusted
          ? `Moved to ${adjustedTo.toUpperCase()}, the closest the theme supports (too dark or too light).`
          : "Type or pick a hex colour to set the three sliders below."}
      </FieldDescription>
      <FieldError>Enter a hex colour, like #3B82F6 or #38F.</FieldError>
    </Field>
  );
}
