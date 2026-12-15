// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, isInSrgbGamut, parseOklch, rateContrast } from "./color";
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
