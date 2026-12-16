import { contrastRatio, formatOklch, type Oklch } from "./color";

/**
 * Generates Eira's light and dark token sets from a handful of decisions.
 * `defaultThemeConfig` reproduces styles/eira.css exactly (a test keeps them in sync),
 * so the playground always starts from the shipped theme.
 */

export type SpringFeel = "gentle" | "bouncy" | "off";

export type ThemeConfig = {
  /** Brand hue in degrees (0–360). Neutrals are tinted towards it. */
  hue: number;
  /** Brand chroma (colourfulness), 0–0.3. */
  chroma: number;
  /** Primary lightness in light mode (0–1). Dark mode uses a lighter step. */
  lightness: number;
  /** How much the neutrals (backgrounds, borders, text) lean towards the brand hue. */
  neutralTint: number;
  /** Base corner radius in rem. */
  radius: number;
  /** Multiplies every duration token: 0.5 is twice as fast, 2 is twice as slow. */
  speed: number;
  /** Which curve `--ease-spring` uses for press and release feedback. */
  springFeel: SpringFeel;
};

/**
 * The brand colour range the generator supports: wide enough for every sRGB colour from very
 * dark to near white, at full colourfulness (sRGB tops out at about 0.32).
 */
export const brandLimits = {
  lightness: [0.1, 0.99],
  chroma: [0, 0.33],
} as const satisfies Record<string, readonly [number, number]>;

export const defaultThemeConfig: ThemeConfig = {
  hue: 262,
  chroma: 0.2,
  lightness: 0.52,
  neutralTint: 0.01,
  radius: 0.625,
  speed: 1,
  springFeel: "gentle",
};

export type ThemePreset = {
  id: string;
  name: string;
  description: string;
  config: ThemeConfig;
};

export const themePresets: ThemePreset[] = [
  {
    id: "azulejo",
    name: "Azulejo",
    description: "Eira's default: tile blue, soft corners.",
    config: defaultThemeConfig,
  },
  {
    id: "terracota",
    name: "Terracota",
    description: "Warm clay orange with rounder corners.",
    config: { ...defaultThemeConfig, hue: 40, chroma: 0.15, lightness: 0.56, radius: 0.875 },
  },
  {
    id: "oliveira",
    name: "Oliveira",
    description: "Muted olive green, calm motion.",
    config: {
      ...defaultThemeConfig,
      hue: 128,
      chroma: 0.12,
      lightness: 0.5,
      neutralTint: 0.008,
      speed: 1.25,
    },
  },
  {
    id: "ameixa",
    name: "Ameixa",
    description: "Plum with playful, bouncy motion.",
    config: {
      ...defaultThemeConfig,
      hue: 338,
      chroma: 0.17,
      lightness: 0.5,
      radius: 1,
      springFeel: "bouncy",
    },
  },
  {
    id: "grafite",
    name: "Grafite",
    description: "Near-monochrome, sharp and quick.",
    config: {
      ...defaultThemeConfig,
      hue: 262,
      chroma: 0.02,
      lightness: 0.28,
      neutralTint: 0.004,
      radius: 0.375,
      speed: 0.8,
      springFeel: "off",
    },
  },
  {
    id: "atlantico",
    name: "Atlântico",
    description: "Deep sea teal, cool neutrals, unhurried motion.",
    config: {
      ...defaultThemeConfig,
      hue: 205,
      chroma: 0.11,
      lightness: 0.48,
      neutralTint: 0.012,
      radius: 0.75,
      speed: 1.1,
    },
  },
  {
    id: "rubi",
    name: "Rubi",
    description: "Deep crimson, crisp corners, brisk motion.",
    config: {
      ...defaultThemeConfig,
      hue: 18,
      chroma: 0.19,
      lightness: 0.5,
      neutralTint: 0.008,
      radius: 0.5,
      speed: 0.9,
    },
  },
  {
    id: "lavanda",
    name: "Lavanda",
    description: "Soft lavender, tinted neutrals, slower motion.",
    config: {
      ...defaultThemeConfig,
      hue: 296,
      chroma: 0.12,
      lightness: 0.55,
      neutralTint: 0.016,
      radius: 1,
      speed: 1.2,
    },
  },
];

export const springCurves: Record<SpringFeel, string> = {
  gentle:
    "linear(0, 0.06 2.4%, 0.231 5.2%, 0.495 8.6%, 0.761 12.6%, 0.927 16.6%, 1.022 21%, 1.054 24.6%, 1.059 28.2%, 1.044 33%, 1.012 41.6%, 0.998 50.8%, 0.996 60%, 1)",
  bouncy:
    "linear(0, 0.035 2.1%, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%, 1.077 20.4%, 1.149 24.3%, 1.163 27%, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1)",
  off: "cubic-bezier(0.22, 1, 0.36, 1)",
};

const baseDurations = { instant: 80, fast: 140, base: 220, slow: 360 } as const;

/** Variable name (without `--`) → CSS value, in the order eira.css declares them. */
export type TokenSet = Record<string, string>;
export type ThemeTokens = { light: TokenSet; dark: TokenSet };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Chart series colours: the first is the primary, the rest step round the hue wheel at
 * alternating lightness, so neighbouring series stay apart even for colour-blind readers
 * and in greyscale. They keep some colour even in a near-monochrome theme.
 */
const chartSteps = [
  { hue: 0, light: 0, dark: 0 },
  { hue: 150, light: 0.7, dark: 0.78 },
  { hue: 60, light: 0.6, dark: 0.7 },
  { hue: 210, light: 0.76, dark: 0.84 },
  { hue: 300, light: 0.48, dark: 0.6 },
] as const;

/** Picks whichever of two text colours reads better on `background`. */
function readableOn(background: Oklch, light: Oklch, dark: Oklch): Oklch {
  return contrastRatio(background, light) >= contrastRatio(background, dark) ? light : dark;
}

export function generateTheme(config: ThemeConfig): ThemeTokens {
  const { hue: h, chroma: c, lightness, neutralTint: n } = config;
  const color = (l: number, chroma: number, hue = h) => formatOklch({ l, c: chroma, h: hue });

  const lightOnBrand: Oklch = { l: 0.99, c: 0.005, h };
  const darkOnBrand: Oklch = { l: 0.15, c: c * 0.15, h };

  const primaryLight: Oklch = { l: clamp(lightness, ...brandLimits.lightness), c, h };
  // A lighter step in dark mode, but never so dark that links and tinted text in the brand
  // colour disappear into the dark background (very dark brands become a light step).
  const primaryDark: Oklch = {
    l: clamp(Math.max(lightness + 0.14, 0.62), 0.1, 0.95),
    c: c * 0.85,
    h,
  };

  const light: TokenSet = {
    radius: `${config.radius}rem`,
    background: color(0.99, n * 0.2),
    foreground: color(0.2, n * 2),
    surface: "oklch(1 0 0)",
    "surface-foreground": color(0.2, n * 2),
    muted: color(0.96, n * 0.6),
    "muted-foreground": color(0.5, n * 2),
    border: color(0.91, n * 0.8),
    input: color(0.88, n),
    ring: color(clamp(lightness + 0.06, 0.1, 0.95), c),
    primary: formatOklch(primaryLight),
    "primary-foreground": formatOklch(readableOn(primaryLight, lightOnBrand, darkOnBrand)),
    secondary: color(0.94, c * 0.1),
    "secondary-foreground": color(0.3, c * 0.4),
    accent: color(0.95, c * 0.075),
    "accent-foreground": color(0.25, c * 0.3),
    destructive: "oklch(0.58 0.22 25)",
    "destructive-foreground": "oklch(0.99 0.01 25)",
  };

  const chartChroma = clamp(c, 0.1, 0.2);
  chartSteps.forEach((step, index) => {
    light[`chart-${index + 1}`] =
      index === 0
        ? formatOklch(primaryLight)
        : color(step.light, chartChroma, (h + step.hue) % 360);
  });

  for (const [name, ms] of Object.entries(baseDurations)) {
    light[`duration-${name}`] = `${Math.round(ms * config.speed)}ms`;
  }
  light["ease-smooth"] = springCurves.off;
  light["ease-emphasized"] = "cubic-bezier(0.65, 0, 0.35, 1)";
  light["ease-spring"] = springCurves[config.springFeel];
  light["ease-bounce"] = springCurves.bouncy;

  const dark: TokenSet = {
    background: color(0.16, n * 1.5),
    foreground: color(0.96, n * 0.6),
    surface: color(0.2, n * 1.8),
    "surface-foreground": color(0.96, n * 0.6),
    muted: color(0.25, n * 1.8),
    "muted-foreground": color(0.7, n * 2),
    border: color(0.3, n * 2),
    input: color(0.34, n * 2),
    ring: color(clamp(lightness + 0.16, 0.1, 0.95), c * 0.85),
    primary: formatOklch(primaryDark),
    "primary-foreground": formatOklch(readableOn(primaryDark, lightOnBrand, darkOnBrand)),
    secondary: color(0.28, c * 0.2),
    "secondary-foreground": color(0.92, c * 0.15),
    accent: color(0.27, c * 0.15),
    "accent-foreground": color(0.94, c * 0.1),
    destructive: "oklch(0.65 0.2 25)",
    "destructive-foreground": "oklch(0.15 0.03 25)",
  };
  chartSteps.forEach((step, index) => {
    dark[`chart-${index + 1}`] =
      index === 0
        ? formatOklch(primaryDark)
        : color(step.dark, chartChroma * 0.9, (h + step.hue) % 360);
  });

  return { light, dark };
}

/** Light tokens alone (dark mode off) or light tokens overlaid with dark ones. */
export function tokensFor(theme: ThemeTokens, mode: "light" | "dark"): TokenSet {
  return mode === "light" ? theme.light : { ...theme.light, ...theme.dark };
}

/** Tokens as a React `style` object of CSS custom properties. */
export function toStyleVariables(tokens: TokenSet): Record<`--${string}`, string> {
  return Object.fromEntries(
    Object.entries(tokens).map(([name, value]) => [`--${name}`, value]),
  ) as Record<`--${string}`, string>;
}

/** `:root` and `.dark` blocks, ready to paste over the ones in eira.css. */
export function toCss(theme: ThemeTokens): string {
  const block = (selector: string, tokens: TokenSet) =>
    `${selector} {\n${Object.entries(tokens)
      .map(([name, value]) => `  --${name}: ${value};`)
      .join("\n")}\n}`;
  return `${block(":root", theme.light)}\n\n${block(".dark", theme.dark)}\n`;
}
