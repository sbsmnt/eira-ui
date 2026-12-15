/** An OKLCH colour: lightness 0–1, chroma ≥ 0, hue in degrees. */
export type Oklch = { l: number; c: number; h: number };

const OKLCH_PATTERN = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;

export function parseOklch(value: string): Oklch | null {
  const match = OKLCH_PATTERN.exec(value.trim());
  if (!match) return null;
  return { l: Number(match[1]), c: Number(match[2]), h: Number(match[3]) };
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

export function formatOklch({ l, c, h }: Oklch): string {
  return `oklch(${round(l, 3)} ${round(c, 3)} ${Math.round(h)})`;
}

/** OKLCH → linear-light sRGB (unclamped, so out-of-gamut channels fall outside 0–1). */
export function oklchToLinearSrgb({ l, c, h }: Oklch): [number, number, number] {
  const radians = (h * Math.PI) / 180;
  const a = c * Math.cos(radians);
  const b = c * Math.sin(radians);

  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

/** True when the colour can be shown on a standard sRGB screen without clipping. */
export function isInSrgbGamut(color: Oklch, tolerance = 0.001): boolean {
  return oklchToLinearSrgb(color).every(
    (channel) => channel >= -tolerance && channel <= 1 + tolerance,
  );
}

/** WCAG 2 relative luminance. */
export function relativeLuminance(color: Oklch): number {
  const [r, g, b] = oklchToLinearSrgb(color).map((channel) =>
    Math.min(1, Math.max(0, channel)),
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio, from 1 (none) to 21 (black on white). */
export function contrastRatio(a: Oklch, b: Oklch): number {
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (lighter + 0.05) / (darker + 0.05);
}

export type ContrastRating = "AAA" | "AA" | "AA Large" | "Fail";

/** WCAG 2 rating for normal-size text (AA Large applies to ≥ 24px or bold ≥ 18.66px). */
export function rateContrast(ratio: number): ContrastRating {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA Large";
  return "Fail";
}
