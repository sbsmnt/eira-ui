"use client";

import { Button } from "@eira/ui/components/button";
import { cn } from "@eira/ui/lib/utils";
import {
  brandLimits,
  defaultThemeConfig,
  generateTheme,
  type SpringFeel,
  type ThemeConfig,
  themePresets,
  tokensFor,
} from "@eira/ui/theme/generate";
import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ContrastTable } from "./contrast-table";
import { ControlGroup, RangeControl, SegmentedControl, SwitchControl } from "./controls";
import { ExportPanel } from "./export-panel";
import { HexColorControl } from "./hex-control";
import { ThemePreview } from "./theme-preview";

type PreviewMode = "light" | "dark" | "both";

type PlaygroundState = {
  config: ThemeConfig;
  preview: PreviewMode;
  reducedMotion: boolean;
};

const initialState: PlaygroundState = {
  config: defaultThemeConfig,
  preview: "both",
  reducedMotion: false,
};

// URL keys, so a theme can be shared or bookmarked while comparing options.
const numberParams = {
  h: "hue",
  c: "chroma",
  l: "lightness",
  n: "neutralTint",
  r: "radius",
  s: "speed",
} as const satisfies Record<string, keyof ThemeConfig>;

function readUrl(): PlaygroundState {
  const params = new URLSearchParams(window.location.search);
  const config = { ...defaultThemeConfig };
  for (const [key, field] of Object.entries(numberParams)) {
    const value = Number(params.get(key));
    if (params.has(key) && Number.isFinite(value)) config[field] = value;
  }
  const feel = params.get("spring");
  if (feel === "gentle" || feel === "bouncy" || feel === "off") config.springFeel = feel;
  const preview = params.get("mode");
  return {
    config,
    preview: preview === "light" || preview === "dark" ? preview : "both",
    reducedMotion: params.get("rm") === "1",
  };
}

/** The playground's URL for a state: only settings that differ from the defaults. */
function urlFor({ config, preview, reducedMotion }: PlaygroundState) {
  const params = new URLSearchParams();
  for (const [key, field] of Object.entries(numberParams)) {
    if (config[field] !== defaultThemeConfig[field]) params.set(key, String(config[field]));
  }
  if (config.springFeel !== defaultThemeConfig.springFeel) params.set("spring", config.springFeel);
  if (preview !== "both") params.set("mode", preview);
  if (reducedMotion) params.set("rm", "1");
  const query = params.toString();
  return `${window.location.pathname}${query ? `?${query}` : ""}`;
}

// Safari throws a SecurityError past 100 history.replaceState calls in 10 seconds, and a slider
// drag changes the state on every tick, so the URL follows once the controls settle.
const URL_SYNC_DELAY = 300;

const sameConfig = (a: ThemeConfig, b: ThemeConfig) =>
  (Object.keys(a) as (keyof ThemeConfig)[]).every((key) => a[key] === b[key]);

export function ThemePlayground() {
  const [state, setState] = useState<PlaygroundState>(initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setState(readUrl());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timeout = window.setTimeout(() => {
      const url = urlFor(state);
      if (url !== `${window.location.pathname}${window.location.search}`) {
        window.history.replaceState(null, "", url);
      }
    }, URL_SYNC_DELAY);
    return () => window.clearTimeout(timeout);
  }, [state, ready]);

  const { config, preview, reducedMotion } = state;
  const theme = useMemo(() => generateTheme(config), [config]);
  const modes: ("light" | "dark")[] = preview === "both" ? ["light", "dark"] : [preview];

  const update = <K extends keyof ThemeConfig>(key: K, value: ThemeConfig[K]) =>
    setState((current) => ({ ...current, config: { ...current.config, [key]: value } }));

  const hueTrack = {
    background: `linear-gradient(to right, ${Array.from(
      { length: 13 },
      (_, i) => `oklch(${config.lightness + 0.1} ${config.chroma} ${i * 30})`,
    ).join(", ")})`,
  };

  return (
    <div className="mx-auto grid max-w-384 gap-8 px-6 py-10 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:pr-2">
        <div className="grid gap-6">
          <ControlGroup title="Presets">
            <div className="grid grid-cols-2 gap-2">
              {themePresets.map((preset) => {
                const active = sameConfig(preset.config, config);
                const swatch = generateTheme(preset.config).light.primary;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.description}
                    aria-pressed={active}
                    onClick={() => setState((current) => ({ ...current, config: preset.config }))}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm",
                      "transition-[border-color,background-color,transform] duration-(--duration-fast) ease-(--ease-spring)",
                      "hover:bg-accent active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      "aria-pressed:border-primary aria-pressed:bg-accent",
                    )}
                  >
                    <span
                      className="size-4 shrink-0 rounded-full border border-black/10"
                      style={{ background: swatch }}
                      aria-hidden
                    />
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </ControlGroup>

          <ControlGroup title="Colour">
            <HexColorControl
              value={{ hue: config.hue, chroma: config.chroma, lightness: config.lightness }}
              onChange={(brand) =>
                setState((current) => ({ ...current, config: { ...current.config, ...brand } }))
              }
            />
            <RangeControl
              label="Brand hue"
              value={config.hue}
              min={0}
              max={360}
              step={1}
              format={(v) => `${Math.round(v)}°`}
              trackStyle={hueTrack}
              onChange={(v) => update("hue", v)}
            />
            <RangeControl
              label="Colourfulness"
              value={config.chroma}
              min={brandLimits.chroma[0]}
              max={brandLimits.chroma[1]}
              step={0.005}
              format={(v) => v.toFixed(3)}
              hint="OKLCH chroma. High values may fall outside standard screens (marked P3)."
              onChange={(v) => update("chroma", v)}
            />
            <RangeControl
              label="Primary lightness"
              value={config.lightness}
              min={brandLimits.lightness[0]}
              max={brandLimits.lightness[1]}
              step={0.01}
              format={(v) => v.toFixed(2)}
              hint="Button text switches between light and dark to stay readable."
              onChange={(v) => update("lightness", v)}
            />
            <RangeControl
              label="Neutral tint"
              value={config.neutralTint}
              min={0}
              max={0.03}
              step={0.001}
              format={(v) => v.toFixed(3)}
              hint="How much backgrounds, borders and text lean towards the brand hue."
              onChange={(v) => update("neutralTint", v)}
            />
          </ControlGroup>

          <ControlGroup title="Shape">
            <RangeControl
              label="Corner radius"
              value={config.radius}
              min={0}
              max={1.5}
              step={0.125}
              format={(v) => `${v}rem`}
              onChange={(v) => update("radius", v)}
            />
          </ControlGroup>

          <ControlGroup title="Motion">
            <RangeControl
              label="Speed"
              value={config.speed}
              min={0.5}
              max={2}
              step={0.05}
              format={(v) => `${v.toFixed(2)}× duration`}
              hint="Scales every duration token. Lower is snappier."
              onChange={(v) => update("speed", v)}
            />
            <SegmentedControl<SpringFeel>
              label="Spring feel"
              value={config.springFeel}
              onChange={(v) => update("springFeel", v)}
              options={[
                { value: "gentle", label: "Gentle" },
                { value: "bouncy", label: "Bouncy" },
                { value: "off", label: "Off" },
              ]}
            />
            <SwitchControl
              label="Simulate reduced motion"
              hint="Preview what users with reduced motion enabled will see."
              checked={reducedMotion}
              onChange={(checked) =>
                setState((current) => ({ ...current, reducedMotion: checked }))
              }
            />
          </ControlGroup>

          <ControlGroup title="Preview">
            <SegmentedControl<PreviewMode>
              label="Mode"
              value={preview}
              onChange={(v) => setState((current) => ({ ...current, preview: v }))}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
                { value: "both", label: "Both" },
              ]}
            />
          </ControlGroup>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setState(initialState)}
            disabled={
              sameConfig(config, defaultThemeConfig) && preview === "both" && !reducedMotion
            }
            className="justify-self-start"
          >
            <RotateCcw /> Reset to Eira default
          </Button>
        </div>
      </aside>

      <div className="grid min-w-0 gap-8">
        <div className={cn("grid gap-6", modes.length === 2 && "2xl:grid-cols-2")}>
          {modes.map((mode) => (
            <ThemePreview
              key={mode}
              mode={mode}
              tokens={
                reducedMotion
                  ? {
                      ...tokensFor(theme, mode),
                      "duration-instant": "0ms",
                      "duration-fast": "0ms",
                      "duration-base": "0ms",
                      "duration-slow": "0ms",
                    }
                  : tokensFor(theme, mode)
              }
              reducedMotion={reducedMotion}
            />
          ))}
        </div>

        <div className={cn("grid gap-6", modes.length === 2 && "xl:grid-cols-2")}>
          {modes.map((mode) => (
            <ContrastTable key={mode} mode={mode} tokens={tokensFor(theme, mode)} />
          ))}
        </div>

        <ExportPanel
          theme={theme}
          config={config}
          getShareUrl={() => new URL(urlFor(state), window.location.origin).href}
        />
      </div>
    </div>
  );
}
