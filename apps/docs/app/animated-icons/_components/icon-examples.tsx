"use client";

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
import { Tabs, TabsList, TabsTrigger } from "@eira/ui/components/tabs";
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
      size="sm"
      aria-pressed={liked}
      onClick={() => setLiked((value) => !value)}
      className="aria-pressed:text-destructive"
    >
      <Heart animation="fill" animate={liked} /> {liked ? "Liked" : "Like"}
    </Button>
  );
}

/** Copy swaps to a check that ticks, then swaps back. */
function CopyDemo() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [copied]);
  return (
    <Button variant="outline" size="sm" onClick={() => setCopied(true)}>
      {copied ? <Check animate /> : <Copy />}
      {copied ? "Copied" : "Copy link"}
    </Button>
  );
}

/** Spins while loading; the loop stops when the work is done. */
function LoadingDemo() {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timeout = window.setTimeout(() => setLoading(false), 2200);
    return () => window.clearTimeout(timeout);
  }, [loading]);
  return (
    <Button variant="outline" size="sm" aria-busy={loading} onClick={() => setLoading(true)}>
      <RefreshCw animation="spin" loop animate={loading} />
      {loading ? "Syncing…" : "Sync now"}
    </Button>
  );
}

function ThemeSwitchDemo() {
  const [dark, setDark] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={dark}
      onClick={() => setDark((value) => !value)}
    >
      {dark ? <Moon animate /> : <Sun animation="spin" animate />}
      {dark ? "Dark" : "Light"}
    </Button>
  );
}

function PasswordDemo() {
  const [visible, setVisible] = useState(false);
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-pressed={visible}
      onClick={() => setVisible((value) => !value)}
    >
      <Eye animation={visible ? "look" : "default"} /> {visible ? "Hide" : "Show"} password
    </Button>
  );
}

const navigation = [
  { label: "Search", Icon: Search },
  { label: "Notifications", Icon: Bell },
  { label: "Favourites", Icon: Heart },
  { label: "Settings", Icon: Settings },
];

function NavigationDemo() {
  const [active, setActive] = useState("Search");
  return (
    <nav aria-label="Example" className="grid w-52 gap-0.5 rounded-lg border p-1.5">
      {navigation.map(({ label, Icon }) => (
        <button
          key={label}
          type="button"
          aria-pressed={active === label}
          onClick={() => setActive(label)}
          className={cn(
            "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm text-muted-foreground",
            "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground",
            "aria-pressed:bg-accent aria-pressed:font-medium aria-pressed:text-foreground",
            "outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <Icon size={16} /> {label}
        </button>
      ))}
    </nav>
  );
}

const drawn = [Check, Sparkles, Heart, Send, Lock, Download];

export function IconExamples() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        wide
        title="In buttons and links"
        description="With no props, an icon plays when the button or link around it is hovered or focused with the keyboard. Swap the import from lucide-react and keep the JSX."
      >
        <Button>
          Continue <ArrowRight />
        </Button>
        <Button variant="secondary">
          <Download /> Download
        </Button>
        <Button variant="outline">
          <Plus /> New project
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
        description="animate plays it on demand: the bell rings when a notification arrives, the heart fills while liked."
      >
        <NotificationDemo />
        <LikeDemo />
      </Demo>

      <Demo
        title="Feedback for actions"
        description="Swap icons to confirm an action, or loop one while work is in progress. The loop ends as soon as animate turns false."
      >
        <CopyDemo />
        <LoadingDemo />
      </Demo>

      <Demo
        title="Toggles"
        description="Each state gets its own icon and animation, played as it appears."
      >
        <ThemeSwitchDemo />
        <PasswordDemo />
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
        title="Navigation"
        description="Links, menu items and tabs count as the icon's trigger too, so a whole row animates its icon on hover."
        className="items-start gap-6"
      >
        <NavigationDemo />
        <Tabs defaultValue="search">
          <TabsList variant="pills" aria-label="Example tabs">
            <TabsTrigger value="search">
              <Search /> Find
            </TabsTrigger>
            <TabsTrigger value="send">
              <Send /> Share
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </Demo>

      <Demo
        title="Drawn in"
        description='animation="draw" traces the strokes part by part. With animateOn="view", they draw as they scroll into view.'
      >
        {drawn.map((Icon) => (
          <Icon
            key={Icon.displayName}
            animation="draw"
            animateOn="view"
            size={32}
            strokeWidth={1.5}
            className="text-primary"
          />
        ))}
      </Demo>

      <Demo
        title="Sizes and strokes"
        description="size sets width and height (24 by default); strokeWidth works as in Lucide. Hover any of them."
      >
        {[
          [16, 2],
          [20, 2],
          [24, 2],
          [32, 1.75],
          [48, 1.5],
        ].map(([size, stroke]) => (
          <Bell key={size} size={size} strokeWidth={stroke} />
        ))}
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
  );
}

const props: [string, string, string, string][] = [
  [
    "animation",
    "string",
    '"default"',
    'Which animation plays: "default", one of the icon\'s own, or "draw".',
  ],
  [
    "animateOn",
    '"hover" | "tap" | "view" | "none"',
    '"hover"',
    "What plays it. Hover uses the hover or keyboard focus of the button, link, tab or menu item around the icon, or of the icon itself.",
  ],
  [
    "animate",
    "boolean",
    "—",
    "Plays while true, whatever the trigger. For app state like unread mail.",
  ],
  ["loop", "boolean", "false", "Repeats the animation for as long as it plays."],
  ["size", "number | string", "24", "Width and height. Inside a Button, the button sizes it."],
  ["strokeWidth", "number | string", "2", "Stroke width, as in Lucide."],
];

export function IconProps() {
  return (
    <div className="overflow-x-auto rounded-xl border bg-surface shadow-xs">
      <table className="w-full text-left text-sm">
        <thead className="border-b text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Prop</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Default</th>
            <th className="px-4 py-3 font-medium">Description</th>
          </tr>
        </thead>
        <tbody>
          {props.map(([prop, type, fallback, description]) => (
            <tr key={prop} className="border-b last:border-b-0">
              <td className="px-4 py-3 font-mono text-xs">{prop}</td>
              <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{type}</td>
              <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{fallback}</td>
              <td className="px-4 py-3 text-muted-foreground">{description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
