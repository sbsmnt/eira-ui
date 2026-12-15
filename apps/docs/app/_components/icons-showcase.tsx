"use client";

import type { AnimatedIcon } from "@eira/ui/components/animated-icon";
import { Button } from "@eira/ui/components/button";
import { ArrowRight } from "@eira/ui/components/icons/arrow-right";
import { Bell } from "@eira/ui/components/icons/bell";
import { Check } from "@eira/ui/components/icons/check";
import { Copy } from "@eira/ui/components/icons/copy";
import { Download } from "@eira/ui/components/icons/download";
import { ExternalLink } from "@eira/ui/components/icons/external-link";
import { Eye } from "@eira/ui/components/icons/eye";
import { Heart } from "@eira/ui/components/icons/heart";
import { Lock } from "@eira/ui/components/icons/lock";
import { Moon } from "@eira/ui/components/icons/moon";
import { Plus } from "@eira/ui/components/icons/plus";
import { RefreshCw } from "@eira/ui/components/icons/refresh-cw";
import { Search } from "@eira/ui/components/icons/search";
import { Send } from "@eira/ui/components/icons/send";
import { Settings } from "@eira/ui/components/icons/settings";
import { Sparkles } from "@eira/ui/components/icons/sparkles";
import { Sun } from "@eira/ui/components/icons/sun";
import { Trash2 } from "@eira/ui/components/icons/trash-2";
import { cn } from "@eira/ui/lib/utils";
import {
  LucideArrowRight,
  LucideBell,
  LucideHeart,
  LucideSettings,
  LucideSparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Demo } from "~/app/_components/demo";
import { SwitchControl } from "~/app/themes/_components/controls";

const icons: { name: string; Icon: AnimatedIcon }[] = [
  { name: "arrow-right", Icon: ArrowRight },
  { name: "bell", Icon: Bell },
  { name: "check", Icon: Check },
  { name: "copy", Icon: Copy },
  { name: "download", Icon: Download },
  { name: "external-link", Icon: ExternalLink },
  { name: "eye", Icon: Eye },
  { name: "heart", Icon: Heart },
  { name: "lock", Icon: Lock },
  { name: "moon", Icon: Moon },
  { name: "plus", Icon: Plus },
  { name: "refresh-cw", Icon: RefreshCw },
  { name: "search", Icon: Search },
  { name: "send", Icon: Send },
  { name: "settings", Icon: Settings },
  { name: "sparkles", Icon: Sparkles },
  { name: "sun", Icon: Sun },
  { name: "trash-2", Icon: Trash2 },
];

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border bg-muted/60 px-4 py-3 font-mono text-[0.8125rem] leading-relaxed">
      <code>{children}</code>
    </pre>
  );
}

/** Big preview of one icon with its animations, a loop switch and a replay button. */
function Playground({ selected }: { selected: (typeof icons)[number] }) {
  const { name, Icon } = selected;
  const [animation, setAnimation] = useState("default");
  const [loop, setLoop] = useState(false);
  const [playing, setPlaying] = useState(false);

  // A new icon starts on its default animation.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset only when the icon changes.
  useEffect(() => {
    setAnimation("default");
    setPlaying(false);
  }, [name]);

  // Replaying needs a frame at rest first, so Motion sees the change.
  function replay(next = animation) {
    setAnimation(next);
    setPlaying(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setPlaying(true)));
  }

  const component = Icon.displayName;
  const props = [animation !== "default" && `animation="${animation}"`, loop && "loop"].filter(
    Boolean,
  );

  return (
    <section className="grid gap-6 rounded-xl border bg-surface p-6 shadow-xs md:grid-cols-[14rem_minmax(0,1fr)]">
      <div className="relative grid aspect-square place-items-center rounded-lg border bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-size-[1.5rem_1.5rem] bg-center">
        <Icon
          size={88}
          strokeWidth={1.75}
          animation={animation}
          loop={loop}
          animate={playing || loop}
        />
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

      <div className="grid min-w-0 content-start gap-5">
        <div>
          <h3 className="font-mono text-lg font-semibold">{name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick an animation to play it. Every icon can also draw its strokes.
          </p>
        </div>

        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Animation</legend>
          {Icon.animations.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={animation === option}
              onClick={() => replay(option)}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1 font-mono text-xs text-muted-foreground",
                "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground",
                "aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary",
                "outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              {option}
            </button>
          ))}
        </fieldset>

        <div className="max-w-xs">
          <SwitchControl
            label="Loop"
            hint="Repeat for as long as it plays."
            checked={loop}
            onChange={(next) => {
              setLoop(next);
              if (!next) setPlaying(false);
            }}
          />
        </div>

        <div className="grid gap-2">
          <CodeBlock>{`pnpm dlx shadcn add @eira/icon-${name}`}</CodeBlock>
          <CodeBlock>
            {`import { ${component} } from "@/components/ui/icons/${name}";\n\n<${component}${props.length ? ` ${props.join(" ")}` : ""} />`}
          </CodeBlock>
        </div>
      </div>
    </section>
  );
}

function Gallery({ selected, onSelect }: { selected: string; onSelect: (name: string) => void }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
      {icons.map(({ name, Icon }) => (
        <li key={name}>
          <button
            type="button"
            aria-pressed={selected === name}
            onClick={() => onSelect(name)}
            className={cn(
              "flex w-full cursor-pointer flex-col items-center gap-2.5 rounded-lg border bg-surface px-2 pt-5 pb-3",
              "text-muted-foreground transition-[border-color,background-color,color] duration-(--duration-fast)",
              "hover:border-ring/60 hover:text-foreground",
              "aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:text-foreground",
              "outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <Icon size={28} />
            <span className="w-full truncate text-center font-mono text-xs">{name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Rings for a moment whenever a notification arrives. */
function NotificationDemo() {
  const [count, setCount] = useState(0);
  const [ringing, setRinging] = useState(false);

  useEffect(() => {
    if (count === 0) return;
    setRinging(true);
    const timeout = window.setTimeout(() => setRinging(false), 1600);
    return () => window.clearTimeout(timeout);
  }, [count]);

  return (
    <div className="flex items-center gap-3">
      <span className="relative inline-grid size-9 place-items-center rounded-md border">
        <Bell size={18} animation="ring" loop animate={ringing} aria-label="Notifications" />
        {count > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] font-semibold text-primary-foreground tabular-nums">
            {count}
          </span>
        )}
      </span>
      <Button variant="outline" size="sm" onClick={() => setCount((value) => value + 1)}>
        <Send /> Send a notification
      </Button>
    </div>
  );
}

function LikeDemo() {
  const [liked, setLiked] = useState(false);
  return (
    <Button
      variant="outline"
      aria-pressed={liked}
      onClick={() => setLiked((value) => !value)}
      className="aria-pressed:text-destructive"
    >
      <Heart animation="fill" animate={liked} /> {liked ? "Liked" : "Like"}
    </Button>
  );
}

const props: [string, string, string][] = [
  ["animation", "string", 'Which animation plays: "default", one of the icon\'s own, or "draw".'],
  [
    "animateOn",
    '"hover" | "tap" | "view" | "none"',
    '"hover" (default) uses the hover or keyboard focus of the button or link around the icon, or of the icon itself.',
  ],
  ["animate", "boolean", "Plays while true, whatever the trigger. For app state like unread mail."],
  ["loop", "boolean", "Repeats the animation for as long as it plays."],
  [
    "size",
    "number | string",
    "Width and height. 24 by default; inside a Button the button sizes it.",
  ],
  ["strokeWidth", "number", "Stroke width, 2 by default, like Lucide."],
];

export function IconsShowcase() {
  const [selected, setSelected] = useState("bell");
  const current = icons.find((icon) => icon.name === selected) ?? icons[0];
  if (!current) return null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Playground selected={current} />
      <Gallery selected={selected} onSelect={setSelected} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
        <Demo
          wide
          title="In a button"
          description="With no props, an icon plays when the button or link around it is hovered or focused with the keyboard. Swap the import from lucide-react and keep the JSX."
        >
          <Button>
            Continue <ArrowRight />
          </Button>
          <Button variant="secondary">
            <Download /> Download
          </Button>
          <Button variant="outline">
            <Copy /> Copy link
          </Button>
          <Button variant="outline">
            <Settings /> Settings
          </Button>
          <Button variant="destructive">
            <Trash2 /> Delete
          </Button>
          <Button variant="link" asChild>
            <a href="https://lucide.dev" target="_blank" rel="noreferrer">
              Lucide <ExternalLink />
            </a>
          </Button>
        </Demo>

        <Demo
          title="Driven by app state"
          description="animate plays it on demand: here the bell rings when a notification arrives, and the heart fills while liked."
        >
          <NotificationDemo />
          <LikeDemo />
        </Demo>

        <Demo
          title="On tap and in view"
          description='animateOn="tap" plays while pressed; animateOn="view" plays as the icon scrolls into view.'
        >
          <Button variant="outline" size="sm">
            <Lock animateOn="tap" /> Hold to unlock
          </Button>
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles animateOn="view" loop size={20} className="text-primary" />
            New this week
          </span>
        </Demo>

        <Demo
          wide
          title="Plain Lucide icons"
          description='Icons straight from lucide-react move too, with no extra code: the theme picks a whole-icon motion from the name (arrows nudge, gears turn, bells and bins wiggle, everything else pops). Change it with data-icon-motion, or turn it off with data-icon-motion="none".'
        >
          <Button variant="outline">
            Continue <LucideArrowRight />
          </Button>
          <Button variant="outline">
            <LucideSettings /> Settings
          </Button>
          <Button variant="outline">
            <LucideBell /> Notify me
          </Button>
          <Button variant="outline">
            <LucideHeart /> Like
          </Button>
          <Button variant="outline" data-icon-motion="none">
            <LucideSparkles /> No motion
          </Button>
        </Demo>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-surface shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Prop</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Description</th>
            </tr>
          </thead>
          <tbody>
            {props.map(([prop, type, description]) => (
              <tr key={prop} className="border-b last:border-b-0">
                <td className="px-4 py-3 font-mono text-xs">{prop}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{type}</td>
                <td className="px-4 py-3 text-muted-foreground">{description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
