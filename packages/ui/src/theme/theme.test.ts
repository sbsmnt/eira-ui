// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  hexToOklch,
  isInSrgbGamut,
  oklchToHex,
  parseHex,
  parseOklch,
  rateContrast,
} from "./color";
import { defaultThemeConfig, generateTheme, themePresets, toCss } from "./generate";

/** Reads the custom properties declared directly in a top-level block of eira.css. */
function readBlock(selector: string): Record<string, string> {
  const css = readFileSync(new URL("../styles/eira.css", import.meta.url), "utf8");
  const start = css.indexOf(`\n${selector} {`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("\n}", start));
  const withoutComments = body.replace(/\/\*[\s\S]*?\*\//g, "");
  const tokens: Record<string, string> = {};
  for (const match of withoutComments.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    const [, name, value] = match as unknown as [string, string, string];
    tokens[name] = value.replace(/\s+/g, " ").replace(/\(\s/g, "(").replace(/\s\)/g, ")").trim();
  }
  return tokens;
}

describe("generateTheme", () => {
  it("reproduces eira.css exactly with the default config", () => {
    const theme = generateTheme(defaultThemeConfig);
    expect(theme.light).toEqual(readBlock(":root"));
    expect(theme.dark).toEqual(readBlock(".dark"));
  });

  it("picks dark text on a light primary and light text on a dark one", () => {
    const yellow = generateTheme({ ...defaultThemeConfig, hue: 95, chroma: 0.16, lightness: 0.88 });
    expect(parseOklch(yellow.light["primary-foreground"] ?? "")?.l).toBe(0.15);

    const navy = generateTheme({ ...defaultThemeConfig, lightness: 0.3 });
    expect(parseOklch(navy.light["primary-foreground"] ?? "")?.l).toBe(0.99);
  });

  it("scales durations by speed and swaps the spring curve", () => {
    const theme = generateTheme({ ...defaultThemeConfig, speed: 2, springFeel: "off" });
    expect(theme.light["duration-fast"]).toBe("280ms");
    expect(theme.light["ease-spring"]).toBe("cubic-bezier(0.22, 1, 0.36, 1)");
  });

  it("gives every preset readable primary buttons in both modes", () => {
    for (const preset of themePresets) {
      const { light, dark } = generateTheme(preset.config);
      for (const tokens of [light, { ...light, ...dark }]) {
        const ratio = contrastRatio(
          parseOklch(tokens.primary ?? "") ?? { l: 0, c: 0, h: 0 },
          parseOklch(tokens["primary-foreground"] ?? "") ?? { l: 0, c: 0, h: 0 },
        );
        expect(ratio, preset.name).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("keeps every preset's brand colour readable as text on the page, in both modes", () => {
    // Links, soft badges and tinted labels use the brand colour as text.
    for (const preset of themePresets) {
      const { light, dark } = generateTheme(preset.config);
      for (const tokens of [light, { ...light, ...dark }]) {
        const ratio = contrastRatio(
          parseOklch(tokens.primary ?? "") ?? { l: 0, c: 0, h: 0 },
          parseOklch(tokens.background ?? "") ?? { l: 0, c: 0, h: 0 },
        );
        expect(ratio, preset.name).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("serialises to :root and .dark blocks", () => {
    const css = toCss(generateTheme(defaultThemeConfig));
    expect(css).toContain(":root {\n  --radius: 0.625rem;");
    expect(css).toContain("  --primary: oklch(0.52 0.2 262);");
    expect(css).toContain(".dark {\n  --background: oklch(0.16 0.015 262);");
  });
});

describe("colour helpers", () => {
  it("measures WCAG contrast", () => {
    const black = { l: 0, c: 0, h: 0 };
    const white = { l: 1, c: 0, h: 0 };
    expect(contrastRatio(black, white)).toBeCloseTo(21, 1);
    expect(contrastRatio(white, white)).toBeCloseTo(1, 5);
    expect(rateContrast(4.6)).toBe("AA");
    expect(rateContrast(3.2)).toBe("AA Large");
  });

  it("detects colours outside the sRGB gamut", () => {
    expect(isInSrgbGamut({ l: 0.52, c: 0.2, h: 262 })).toBe(true);
    expect(isInSrgbGamut({ l: 0.7, c: 0.37, h: 150 })).toBe(false);
  });
});

describe("hex conversion", () => {
  it("parses #rgb and #rrggbb, with or without #, and rejects anything else", () => {
    expect(parseHex("#fff")).toEqual([1, 1, 1]);
    expect(parseHex("000000")).toEqual([0, 0, 0]);
    expect(parseHex(" #FF0000 ")).toEqual([1, 0, 0]);
    for (const bad of ["", "#ff", "#ffff", "#gggggg", "red", "#1234567"]) {
      expect(parseHex(bad), bad).toBeNull();
    }
  });

  it("converts known colours to OKLCH", () => {
    const white = hexToOklch("#ffffff");
    expect(white?.l).toBeCloseTo(1, 3);
    expect(white?.c).toBeCloseTo(0, 3);
    const red = hexToOklch("#ff0000");
    expect(red?.l).toBeCloseTo(0.628, 3);
    expect(red?.c).toBeCloseTo(0.258, 3);
    expect(red?.h).toBeCloseTo(29.23, 1);
  });

  it("matches Eira's default primary both ways", () => {
    expect(oklchToHex({ l: 0.52, c: 0.2, h: 262 })).toBe("#1f5ed9");
    const primary = hexToOklch("#1f5ed9");
    expect(primary?.l).toBeCloseTo(0.52, 2);
    expect(primary?.c).toBeCloseTo(0.2, 2);
    expect(primary?.h).toBeCloseTo(262, 0);
  });

  it("keeps a typed brand colour through to the generated primary", () => {
    for (const hex of ["#d0f95f", "#e11d48", "#16a34a"]) {
      const color = hexToOklch(hex);
      if (!color) throw new Error(hex);
      const theme = generateTheme({
        ...defaultThemeConfig,
        hue: color.h,
        chroma: color.c,
        lightness: color.l,
      });
      const primary = parseOklch(theme.light.primary ?? "");
      if (!primary) throw new Error(`No primary for ${hex}`);
      expect(oklchToHex(primary), hex).toBe(hex);
    }
  });

  it("round-trips sRGB colours", () => {
    for (let i = 0; i < 500; i++) {
      const hex = `#${Math.floor(Math.random() * 0xffffff)
        .toString(16)
        .padStart(6, "0")}`;
      const color = hexToOklch(hex);
      if (!color) throw new Error(hex);
      expect(oklchToHex(color), hex).toBe(hex);
    }
  });
});

describe("nested themes", () => {
  // --color-border and the rest are worked out on :root, so a .dark section on a light page would
  // get the page's colours. Utilities such as border-border are fine: Tailwind inlines those.
  it("reads the tokens themselves in plain CSS and arbitrary values", () => {
    const tokens = Object.keys(generateTheme(defaultThemeConfig).dark);
    const rooted = new RegExp(`var\\(--color-(${tokens.join("|")})\\)`);
    const components = new URL("../components/ui/", import.meta.url);
    const files = [
      new URL("../styles/eira.css", import.meta.url),
      ...readdirSync(components)
        .filter((name) => name.endsWith(".tsx"))
        .map((name) => new URL(name, components)),
    ];
    const offenders = files.filter((file) =>
      rooted.test(readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")),
    );
    expect(offenders.map((file) => file.pathname.split("/").pop())).toEqual([]);
  });
});
