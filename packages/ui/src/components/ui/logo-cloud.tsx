"use client";

import {
  AnimatePresence,
  motion,
  type TargetAndTransition,
  useReducedMotionConfig,
} from "motion/react";
import * as React from "react";
import { Marquee } from "@/components/ui/marquee";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The logos of who you work with.
 *
 *   <LogoCloud
 *     label="Teams using Eira"
 *     logos={[
 *       { id: "harbour", name: "Harbour", logo: <HarbourLogo />, href: "https://harbour.example" },
 *       { id: "fern", name: "Fern", logo: <img src="/fern.svg" alt="" /> },
 *     ]}
 *   />
 *
 * "row" sets them out in lines, "boxes" gives each a cell, "marquee" scrolls them past, and
 * "swap" keeps a few places where they take turns, for when there are more than fit.
 *
 * They're toned down to one colour so none shouts over the others, and show their own when
 * pointed at. A logo without a picture is written out as its name. Each name is read out, so
 * pictures need no text of their own. `href` makes a logo a link, except in "swap", where it
 * would be gone before you could follow it.
 */

type Logo = {
  id: string;
  /** Read out, and shown when there's no `logo`. */
  name: string;
  /** An svg or an image. An svg drawn in `currentColor` follows the theme. */
  logo?: React.ReactNode;
  href?: string;
};

type LogoCloudProps = Omit<React.ComponentProps<"section">, "children"> & {
  logos: Logo[];
  /** Names it for screen readers. */
  label: string;
  /** Shown above them, such as "Trusted by teams everywhere". */
  title?: React.ReactNode;
  /** Default "row". */
  layout?: "row" | "boxes" | "marquee" | "swap";
  /** How tall the logos are, as a CSS length, also set as `--logo`. Default "1.75rem". */
  height?: string;
  /** "muted" until pointed at, or "full" for their own colours all the time. Default "muted". */
  color?: "muted" | "full";
  /** For "marquee": pixels a second. Default 40. */
  speed?: number;
  /** For "swap": how many places there are. Default 4. */
  places?: number;
  /** For "swap": seconds between one change and the next. Default 1.6. */
  every?: number;
  /** For "swap": how one gives way to another. Default "blur". */
  effect?: "blur" | "slide" | "flip";
  /** For "marquee" and "swap": holds them still, for a pause button of your own. */
  paused?: boolean;
};

function LogoCloud({
  logos,
  label,
  title,
  layout = "row",
  height = "1.75rem",
  color = "muted",
  speed = 40,
  places = 4,
  every = 1.6,
  effect = "blur",
  paused = false,
  className,
  style,
  ...props
}: LogoCloudProps) {
  const reduced = useReducedMotionConfig();
  const muted = color === "muted";
  // Nothing to take turns with, or nothing should move: they're all shown.
  const swapping = layout === "swap" && !reduced && logos.length > places;
  const shape = layout === "swap" && !swapping ? "row" : layout;

  return (
    <section
      aria-label={label}
      data-slot="logo-cloud"
      data-layout={layout}
      style={{ "--logo": height, ...style } as React.CSSProperties}
      className={cn("grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-8", className)}
      {...props}
    >
      {title && <p className="text-center text-sm text-balance text-muted-foreground">{title}</p>}
      {shape === "marquee" ? (
        <Marquee label={`${label}, scrolling`} speed={speed} paused={paused} gap="3.5rem">
          {logos.map((logo) => (
            <Mark key={logo.id} logo={logo} muted={muted} />
          ))}
        </Marquee>
      ) : shape === "swap" ? (
        <Swapping
          // Starts over with a different set.
          key={`${places} ${logos.map(({ id }) => id).join(" ")}`}
          logos={logos}
          places={places}
          every={every}
          effect={effect}
          paused={paused}
          muted={muted}
        />
      ) : shape === "boxes" ? (
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(7.5rem,100%),1fr))] gap-px overflow-hidden rounded-xl border">
          {logos.map((logo) => (
            <li
              key={logo.id}
              // The lines are drawn by each cell, so an unfinished last row stays clear.
              className="group/logo relative grid min-h-28 place-items-center p-3 outline outline-border"
            >
              <Mark logo={logo} muted={muted} fill />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
          {logos.map((logo) => (
            <li key={logo.id}>
              <Mark logo={logo} muted={muted} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A logo, or the name of whoever has none. */
function Mark({
  logo: { name, logo, href },
  muted,
  fill = false,
}: {
  logo: Logo;
  muted: boolean;
  /** The link covers the whole box. */
  fill?: boolean;
}) {
  const classes = cn(
    "flex h-(--logo) w-max max-w-full items-center rounded-sm outline-none [&_img]:h-full [&_img]:w-auto [&_svg]:h-full [&_svg]:w-auto",
    "transition-[filter,opacity] duration-(--duration-slow) ease-(--ease-smooth)",
    muted &&
      "opacity-60 grayscale hover:opacity-100 hover:grayscale-0 focus-visible:opacity-100 focus-visible:grayscale-0 group-hover/logo:opacity-100 group-hover/logo:grayscale-0",
  );
  const inside = logo ? (
    <>
      <span aria-hidden="true" className="contents">
        {logo}
      </span>
      <span className="sr-only">{name}</span>
    </>
  ) : (
    <span className="text-lg font-semibold tracking-tight whitespace-nowrap">{name}</span>
  );
  if (!href) return <span className={classes}>{inside}</span>;
  return (
    <a
      href={href}
      className={cn(
        classes,
        "focus-visible:ring-2 focus-visible:ring-ring",
        fill
          ? "after:absolute after:inset-0 focus-visible:ring-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          : "focus-visible:ring-offset-4 focus-visible:ring-offset-background",
      )}
    >
      {inside}
    </a>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Taking turns                                                                                 */
/* -------------------------------------------------------------------------------------------- */

const changes: Record<
  NonNullable<LogoCloudProps["effect"]>,
  { from: TargetAndTransition; to: TargetAndTransition }
> = {
  blur: {
    from: { opacity: 0, filter: "blur(8px)", scale: 0.9 },
    to: { opacity: 0, filter: "blur(8px)", scale: 1.05 },
  },
  slide: { from: { opacity: 0, y: "100%" }, to: { opacity: 0, y: "-100%" } },
  flip: { from: { opacity: 0, rotateX: -90 }, to: { opacity: 0, rotateX: 90 } },
};

const divisor = (a: number, b: number): number => (b === 0 ? a : divisor(b, a % b));

/** How far to jump between places, so changes hop about but every place gets its turn. */
function hop(places: number) {
  for (let step = Math.floor(places / 2) + 1; step < places; step++) {
    if (divisor(places, step) === 1) return step;
  }
  return 1;
}

function Swapping({
  logos,
  places,
  every,
  effect,
  paused,
  muted,
}: {
  logos: Logo[];
  places: number;
  every: number;
  effect: NonNullable<LogoCloudProps["effect"]>;
  paused: boolean;
  muted: boolean;
}) {
  const [held, setHeld] = React.useState(false);
  const [{ order }, setState] = React.useState(() => ({
    turn: 0,
    /** The first few are shown, and the rest wait in line. */
    order: logos.map((_, index) => index),
  }));

  React.useEffect(() => {
    if (paused || held) return;
    const timer = setInterval(() => {
      setState(({ turn, order }) => {
        const place = (turn * hop(places)) % places;
        const next = [...order];
        const [coming] = next.splice(places, 1);
        const going = next[place];
        if (coming === undefined || going === undefined) return { turn, order };
        next[place] = coming;
        next.push(going);
        return { turn: turn + 1, order: next };
      });
    }, every * 1000);
    return () => clearInterval(timer);
  }, [paused, held, every, places]);

  const change = changes[effect];
  return (
    <>
      {/* All of them at once for screen readers, rather than whichever happen to be up. */}
      <ul className="sr-only">
        {logos.map(({ id, name }) => (
          <li key={id}>{name}</li>
        ))}
      </ul>
      <div
        aria-hidden="true"
        onPointerEnter={(event) => event.pointerType !== "touch" && setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        className="@container"
      >
        <div
          style={{ "--places": places, "--half": Math.ceil(places / 2) } as React.CSSProperties}
          className={cn(
            // Two by two when narrow, with an odd last one in the middle.
            "grid grid-cols-2 gap-x-6 gap-y-8 @max-2xl:[&>:last-child:nth-child(odd)]:col-span-2",
            places > 4
              ? "@2xl:grid-cols-[repeat(var(--half),minmax(0,1fr))] @5xl:grid-cols-[repeat(var(--places),minmax(0,1fr))]"
              : "@2xl:grid-cols-[repeat(var(--places),minmax(0,1fr))]",
          )}
        >
          {order.slice(0, places).map((shown, place) => {
            const logo = logos[shown];
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: a place stays put, what's in it changes
                key={place}
                className="grid h-(--logo) place-items-center [perspective:30rem] *:col-start-1 *:row-start-1"
              >
                <AnimatePresence initial={false}>
                  {logo && (
                    <motion.div
                      key={logo.id}
                      initial={change.from}
                      animate={{ opacity: 1, filter: "blur(0px)", scale: 1, y: "0%", rotateX: 0 }}
                      exit={change.to}
                      transition={spring.smooth}
                    >
                      {/* No links: one that comes and goes is hard to follow. */}
                      <Mark logo={{ ...logo, href: undefined }} muted={muted} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

export { type Logo, LogoCloud, type LogoCloudProps };
