"use client";

import type { AnimateOn } from "@eira/ui/components/animated-icon";
import { Badge } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import { Check } from "@eira/ui/components/icons/check";
import { Copy } from "@eira/ui/components/icons/copy";
import { RefreshCw } from "@eira/ui/components/icons/refresh-cw";
import { Search } from "@eira/ui/components/icons/search";
import { Input } from "@eira/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@eira/ui/components/select";
import { cn } from "@eira/ui/lib/utils";
import { X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { RangeControl, SegmentedControl, SwitchControl } from "~/app/themes/_components/controls";
import {
  categoryLabel,
  type IconEntry,
  iconCategories,
  iconEntries,
  searchIcons,
} from "./icon-data";

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  return (
    <Button
      size="icon"
      variant="ghost"
      aria-label={copied ? "Copied" : label}
      className="absolute top-1.5 right-1.5 size-7"
      onClick={async () => {
        await navigator.clipboard?.writeText(text);
        setCopied(true);
      }}
    >
      {copied ? <Check animate /> : <Copy />}
    </Button>
  );
}

function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="relative min-w-0">
      <pre className="overflow-x-auto rounded-lg border bg-muted/60 py-3 pr-11 pl-4 font-mono text-[0.8125rem] leading-relaxed">
        <code>{code}</code>
      </pre>
      <CopyButton text={code} label={label} />
    </div>
  );
}

const triggers: { value: AnimateOn; label: string }[] = [
  { value: "hover", label: "Hover" },
  { value: "tap", label: "Tap" },
  { value: "view", label: "View" },
  { value: "none", label: "State" },
];

const triggerHints: Record<AnimateOn, string> = {
  hover: "Plays while the button or link around it is hovered or focused. Hover the preview.",
  tap: "Plays while pressed. Press and hold the preview.",
  view: "Plays when it scrolls into view, and again each time it comes back.",
  none: "Nothing triggers it: the animate prop plays it, e.g. from app state.",
};

/** The selected icon, big, with every prop to try and the code for what's chosen. */
function Inspector({ entry, initialAnimation }: { entry: IconEntry; initialAnimation?: string }) {
  const { name, Icon } = entry;
  const [animation, setAnimation] = useState(initialAnimation ?? "default");
  const [animateOn, setAnimateOn] = useState<AnimateOn>("hover");
  const [playingState, setPlayingState] = useState(true);
  const [loop, setLoop] = useState(false);
  const [size, setSize] = useState(24);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [replaying, setReplaying] = useState(false);
  // Remounting the preview restarts a "view" animation, so it can be seen again.
  const [previewKey, setPreviewKey] = useState(0);

  // A new icon starts on its default animation, or the one the search matched.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset only when the icon changes.
  useEffect(() => {
    setAnimation(initialAnimation ?? "default");
    setReplaying(false);
  }, [name]);

  const replay = (next = animation) => {
    setAnimation(next);
    setReplaying(false);
    setPreviewKey((key) => key + 1);
    requestAnimationFrame(() => requestAnimationFrame(() => setReplaying(true)));
  };

  useEffect(() => {
    if (!replaying || loop) return;
    const timeout = window.setTimeout(() => setReplaying(false), 1400);
    return () => window.clearTimeout(timeout);
  }, [replaying, loop]);

  // A replay plays it whatever the trigger; otherwise the trigger (or the State switch) does.
  const animateProp = replaying ? true : animateOn === "none" ? playingState : undefined;

  const component = Icon.displayName;
  const props = [
    animation !== "default" && `animation="${animation}"`,
    animateOn === "none"
      ? `animate={${playingState}}`
      : animateOn !== "hover" && `animateOn="${animateOn}"`,
    loop && "loop",
    size !== 24 && `size={${size}}`,
    strokeWidth !== 2 && `strokeWidth={${strokeWidth}}`,
  ].filter(Boolean);
  const usage = `import { ${component} } from "@/components/ui/icons/${name}";\n\n<${component}${props.length ? ` ${props.join(" ")}` : ""} />`;
  const descriptions = entry.animations;

  return (
    <section
      aria-label={`${name} icon`}
      className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 rounded-xl border bg-surface p-5 shadow-xs"
    >
      <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-lg border bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-size-[1.5rem_1.5rem] bg-center">
        <Icon
          key={`${name}-${previewKey}`}
          size={Math.max(size * 2.5, 40)}
          strokeWidth={strokeWidth}
          animation={animation}
          animateOn={animateOn}
          animate={animateProp}
          loop={loop}
          className="text-foreground"
        />
        <span className="absolute bottom-2 left-2 rounded bg-surface/80 px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">
          shown at {Math.round((Math.max(size * 2.5, 40) / size) * 10) / 10}×
        </span>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Replay"
          onClick={() => replay()}
          className="absolute top-2 right-2 size-8"
        >
          <RefreshCw />
        </Button>
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-mono text-lg font-semibold">{name}</h2>
        <span className="text-xs text-muted-foreground">{component}</span>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Animation</legend>
        <div className="grid gap-1.5">
          {Icon.animations.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={animation === option}
              onClick={() => replay(option)}
              className={cn(
                "flex cursor-pointer items-baseline gap-3 rounded-md border px-3 py-2 text-left",
                "transition-colors duration-(--duration-fast) hover:bg-accent",
                "aria-pressed:border-primary aria-pressed:bg-primary/8",
                "outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <span className="w-16 shrink-0 font-mono text-xs">{option}</span>
              <span className="text-xs text-muted-foreground">{descriptions[option]}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <SegmentedControl
        label="Trigger"
        value={animateOn}
        options={triggers}
        onChange={(next) => {
          setAnimateOn(next);
          setPreviewKey((key) => key + 1);
        }}
      />
      <p className="-mt-3 text-xs text-muted-foreground">{triggerHints[animateOn]}</p>
      {animateOn === "none" && (
        <SwitchControl label="animate" checked={playingState} onChange={setPlayingState} />
      )}
      <SwitchControl
        label="Loop"
        hint="Repeat for as long as it plays."
        checked={loop}
        onChange={(next) => {
          setLoop(next);
          if (!next) setReplaying(false);
        }}
      />
      <RangeControl
        label="Size"
        value={size}
        min={12}
        max={64}
        step={2}
        format={(value) => `${value}px`}
        onChange={setSize}
      />
      <RangeControl
        label="Stroke width"
        value={strokeWidth}
        min={1}
        max={3}
        step={0.25}
        onChange={setStrokeWidth}
      />

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
        <CodeBlock code={`pnpm dlx shadcn add @eira/icon-${name}`} label="Copy install command" />
        <CodeBlock code={usage} label="Copy code" />
      </div>
    </section>
  );
}

function readIconFromUrl() {
  if (typeof window === "undefined") return null;
  const name = new URLSearchParams(window.location.search).get("icon");
  return iconEntries.some((entry) => entry.name === name) ? name : null;
}

export function IconExplorer() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState("bell");
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const matches = useMemo(
    () => searchIcons(query, category === "all" ? undefined : category),
    [query, category],
  );
  const filtered = Boolean(query.trim()) || category !== "all";
  const selectedMatch = matches.find((match) => match.entry.name === selected);
  const entry = iconEntries.find((icon) => icon.name === selected) ?? iconEntries[0];

  // Open the icon named in the URL, e.g. /animated-icons?icon=trash-2.
  useEffect(() => {
    const fromUrl = readIconFromUrl();
    if (fromUrl) setSelected(fromUrl);
  }, []);

  const select = useCallback((name: string) => {
    setSelected(name);
    const url = new URL(window.location.href);
    url.searchParams.set("icon", name);
    window.history.replaceState(null, "", url);
  }, []);

  // "/" jumps to the search, as on many docs sites.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || target.closest("input, textarea, [contenteditable=true]")) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!entry) return null;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch">
      {/* Wide, this column takes the sidebar's height and the icon grid fills what's left. */}
      <div className="grid gap-4 lg:flex lg:min-w-0 lg:flex-col">
        <div className="flex items-center gap-3">
          <label htmlFor={searchId} className="sr-only">
            Search icons
          </label>
          <Input
            ref={searchRef}
            id={searchId}
            type="search"
            placeholder="Search icons, tags or animations…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setQuery("");
              if (event.key === "Enter" && matches[0]) select(matches[0].entry.name);
            }}
            startIcon={<Search animate={query.length > 0} animation="zoom" />}
            endIcon={
              query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                  className="grid size-6 cursor-pointer place-items-center rounded text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              ) : (
                <kbd className="rounded border bg-muted px-1.5 font-sans text-[0.6875rem] text-muted-foreground">
                  /
                </kbd>
              )
            }
            wrapperClassName="flex-1"
          />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger aria-label="Category" className="w-44 shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <SelectSeparator />
              {iconCategories.map(({ name, count }) => (
                <SelectItem key={name} value={name}>
                  {categoryLabel(name)}{" "}
                  <span className="text-muted-foreground tabular-nums">{count}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {filtered
            ? `${matches.length} of ${iconEntries.length} icons${query.trim() ? ` match “${query.trim()}”` : ""}${category === "all" ? "" : ` in ${categoryLabel(category)}`}.`
            : `${iconEntries.length} icons, most popular first. Hover one to play it, or pick one to try its props.`}
        </p>

        {matches.length === 0 ? (
          <div className="grid place-items-center gap-2 rounded-xl border border-dashed px-6 py-14 text-center">
            <p className="font-medium">
              No icons match “{query.trim()}”
              {category === "all" ? "" : ` in ${categoryLabel(category)}`}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Try a shorter word, a tag like “delete”, or an animation like “spin”. Any other
              lucide-react icon still gets a whole-icon motion from the theme.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
            >
              Clear filters
            </Button>
          </div>
        ) : (
          // Its own scroll area, so the examples and props below are a short scroll away.
          <div className="relative overflow-hidden rounded-xl border bg-muted/30 lg:min-h-80 lg:flex-1">
            <ul
              aria-label="Icons"
              className="grid max-h-[min(32rem,60dvh)] lg:absolute lg:inset-0 lg:max-h-none grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] content-start gap-2 overflow-y-auto overscroll-contain p-2 [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]"
            >
              {matches.map(({ entry: { name, Icon }, animation }) => (
                <li key={name}>
                  <button
                    type="button"
                    aria-pressed={selected === name}
                    onClick={() => select(name)}
                    className={cn(
                      "relative flex w-full cursor-pointer flex-col items-center gap-2 rounded-lg border bg-surface px-2 pt-5 pb-2.5",
                      "text-muted-foreground transition-[border-color,background-color,color] duration-(--duration-fast)",
                      "hover:border-ring/60 hover:text-foreground",
                      "aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:text-foreground",
                      "outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    )}
                  >
                    <Icon size={26} animation={animation ?? "default"} />
                    <span className="w-full truncate text-center font-mono text-[0.6875rem]">
                      {name}
                    </span>
                    {animation && (
                      <Badge
                        size="sm"
                        variant="soft"
                        className="absolute top-1.5 right-1.5 font-mono"
                      >
                        {animation}
                      </Badge>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            {/* A fade at the bottom hints that the list scrolls. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-background/80 to-transparent"
            />
          </div>
        )}
      </div>

      <div className="min-w-0 lg:self-start lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:pr-1 lg:[scrollbar-color:var(--color-border)_transparent] lg:[scrollbar-width:thin]">
        <Inspector entry={entry} initialAnimation={selectedMatch?.animation} />
      </div>
    </div>
  );
}
