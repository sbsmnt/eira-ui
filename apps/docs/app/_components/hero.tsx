"use client";

import { Badge } from "@eira/ui/components/badge";
import { BarList } from "@eira/ui/components/bar-list";
import { Button } from "@eira/ui/components/button";
import { Gauge } from "@eira/ui/components/gauge";
import { ArrowDown } from "@eira/ui/components/icons/arrow-down";
import { Bell } from "@eira/ui/components/icons/bell";
import { Check } from "@eira/ui/components/icons/check";
import { Heart } from "@eira/ui/components/icons/heart";
import { Palette } from "@eira/ui/components/icons/palette";
import { NumberTicker } from "@eira/ui/components/number-ticker";
import { Stat } from "@eira/ui/components/stat";
import { Switch } from "@eira/ui/components/switch";
import { TextEffect } from "@eira/ui/components/text-effect";
import { ease, spring } from "@eira/ui/lib/motion";
import { cn } from "@eira/ui/lib/utils";
import { Accessibility, Terminal, Zap } from "lucide-react";
import {
  AnimatePresence,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import Link from "next/link";
import * as React from "react";

/** How far the pointer is from the collage's centre, from -0.5 to 0.5 on each axis. */
const PointerContext = React.createContext<{
  x: MotionValue<number>;
  y: MotionValue<number>;
} | null>(null);

/** A beat every few seconds that keeps the collage busy; still under reduced motion. */
function useTick(enabled: boolean, every = 2800) {
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => setTick((value) => value + 1), every);
    return () => clearInterval(timer);
  }, [enabled, every]);
  return tick;
}

/**
 * One card in the collage: it bobs gently on its own rhythm and shifts with the pointer, more
 * the higher its `depth`, so the cards seem to float at different heights.
 */
function Floating({
  depth,
  bob,
  className,
  children,
}: {
  depth: number;
  /** Seconds for one bob up and down. */
  bob: number;
  className?: string;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const pointer = React.useContext(PointerContext);
  const fallback = useMotionValue(0);
  const x = useTransform(pointer?.x ?? fallback, (value) => value * depth * 28);
  const y = useTransform(pointer?.y ?? fallback, (value) => value * depth * 22);
  return (
    <motion.div style={{ x, y }} className={cn("lg:absolute", className)}>
      <motion.div
        animate={reduced ? undefined : { y: [0, -7, 0] }}
        transition={{ duration: bob, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

const card =
  "rounded-xl border bg-surface/95 p-4 text-surface-foreground shadow-lg shadow-black/5 backdrop-blur";

const sizeRounds = [
  [
    { name: "M", value: 980 },
    { name: "L", value: 710 },
    { name: "S", value: 620 },
  ],
  [
    { name: "M", value: 1040 },
    { name: "L", value: 1120 },
    { name: "S", value: 590 },
  ],
];
const openRates = [0.42, 0.57, 0.36, 0.49];

/** Live Eira components, floating. Decorative: hidden from screen readers and inert. */
function Collage() {
  const reduced = useReducedMotion();
  const tick = useTick(!reduced);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 90, damping: 18 });
  const y = useSpring(pointerY, { stiffness: 90, damping: 18 });
  const pointer = React.useMemo(() => ({ x, y }), [x, y]);

  const notify = tick % 2 === 1;
  const saved = tick % 3 !== 2;
  const likes = 128 + Math.floor(tick / 2) * 3;

  return (
    <PointerContext.Provider value={pointer}>
      <div
        aria-hidden="true"
        inert
        onPointerMove={(event) => {
          if (reduced) return;
          const box = event.currentTarget.getBoundingClientRect();
          pointerX.set((event.clientX - box.left) / box.width - 0.5);
          pointerY.set((event.clientY - box.top) / box.height - 0.5);
        }}
        onPointerLeave={() => {
          pointerX.set(0);
          pointerY.set(0);
        }}
        className="relative hidden select-none gap-3 sm:grid sm:grid-cols-2 lg:block lg:h-[30rem]"
      >
        <Floating depth={0.6} bob={6} className="lg:top-8 lg:left-0 lg:w-64">
          <Stat
            label="Revenue"
            value={48210}
            format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
            change={0.124}
            changeLabel="vs last month"
            data={[31, 35, 33, 39, 42, 41, 48]}
            className="shadow-lg shadow-black/5"
          />
        </Floating>

        <Floating depth={1} bob={5.2} className="lg:top-0 lg:right-0 lg:w-52">
          <div className={cn(card, "grid justify-items-center")}>
            <Gauge
              label="Open rate"
              value={openRates[Math.floor(tick / 2) % openRates.length] ?? 0.42}
              max={1}
              format={{ style: "percent" }}
              hideRange
              zones={[
                { upTo: 0.4, tone: "warn" },
                { upTo: 1, tone: "good" },
              ]}
              className="max-w-44"
            />
          </div>
        </Floating>

        <Floating depth={1.3} bob={4.6} className="lg:top-64 lg:left-0 lg:w-56">
          <div className={cn(card, "flex items-center gap-3")}>
            <span className="grid size-9 place-items-center rounded-lg bg-primary/12 text-primary">
              <Bell animation="ring" animate={notify} size={18} />
            </span>
            <span className="grid flex-1 gap-0.5">
              <span className="text-sm font-medium">Notifications</span>
              <span className="text-xs text-muted-foreground">{notify ? "On" : "Off"}</span>
            </span>
            <Switch checked={notify} tabIndex={-1} />
          </div>
        </Floating>

        <Floating depth={0.8} bob={5.8} className="lg:top-52 lg:right-0 lg:w-60">
          <div className={card}>
            <p className="mb-2 text-xs font-medium text-muted-foreground">Top sizes this week</p>
            <BarList data={sizeRounds[Math.floor(tick / 3) % 2] ?? []} color="var(--chart-2)" />
          </div>
        </Floating>

        <Floating depth={1.6} bob={4.2} className="lg:bottom-2 lg:left-16 lg:w-56">
          <div className={cn(card, "flex h-14 items-center gap-2.5 py-0")}>
            <AnimatePresence mode="wait" initial={false}>
              {saved ? (
                <motion.span
                  key="saved"
                  className="flex items-center gap-2.5 text-sm font-medium"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={spring.smooth}
                >
                  <span className="grid size-6 place-items-center rounded-full bg-emerald-500 text-white">
                    <Check animation="draw" animate size={14} strokeWidth={3} />
                  </span>
                  Changes saved
                </motion.span>
              ) : (
                <motion.span
                  key="saving"
                  className="flex items-center gap-2.5 text-sm text-muted-foreground"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={spring.smooth}
                >
                  <motion.span
                    className="size-6 rounded-full border-2 border-muted-foreground/30 border-t-primary"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                  />
                  Saving…
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </Floating>

        <Floating depth={2} bob={3.8} className="lg:right-10 lg:bottom-6">
          <div className={cn(card, "flex w-fit items-center gap-2 rounded-full px-3.5 py-2")}>
            <Heart animate={tick % 2 === 0} size={16} className="fill-rose-500 text-rose-500" />
            <NumberTicker value={likes} className="text-sm font-semibold" />
          </div>
        </Floating>
      </div>
    </PointerContext.Provider>
  );
}

/** Soft colour drifting behind the hero, over a fading dot grid. */
function Backdrop() {
  const reduced = useReducedMotion();
  const drift = (x: number[], y: number[], duration: number) =>
    reduced
      ? {}
      : {
          animate: { x, y },
          transition: {
            duration,
            repeat: Number.POSITIVE_INFINITY,
            repeatType: "mirror" as const,
            ease: "easeInOut" as const,
          },
        };
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-6 -top-16 bottom-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[22px_22px] [mask-image:radial-gradient(ellipse_70%_60%_at_60%_40%,black,transparent)]" />
      <motion.div
        className="absolute top-0 right-[8%] size-96 rounded-full bg-primary/20 blur-3xl"
        {...drift([0, -60, 20], [0, 40, -20], 14)}
      />
      <motion.div
        className="absolute top-40 right-[30%] size-80 rounded-full bg-chart-3/15 blur-3xl"
        {...drift([0, 50, -30], [0, -30, 30], 17)}
      />
      <motion.div
        className="absolute -bottom-20 left-[10%] size-72 rounded-full bg-chart-2/12 blur-3xl"
        {...drift([0, 40, -20], [0, -40, 10], 19)}
      />
    </div>
  );
}

const features = [
  { icon: Zap, label: "Springs, not keyframes" },
  { icon: Accessibility, label: "Calm under reduced motion" },
  { icon: Terminal, label: "One command to install" },
];

/** The home page's introduction: what Eira is, shown with its own components. */
export function Hero({ componentCount, iconCount }: { componentCount: number; iconCount: number }) {
  const reduced = useReducedMotion();
  const enter = (delay: number) => ({
    initial: { opacity: 0, y: 14, filter: "blur(6px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: { ...spring.smooth, delay: reduced ? 0 : delay },
  });

  return (
    <section
      id="introduction"
      className="relative isolate grid scroll-mt-32 items-center gap-12 lg:scroll-mt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] xl:gap-16"
    >
      <Backdrop />
      <div className="min-w-0">
        <motion.div {...enter(0)}>
          <Badge variant="soft" dot="pulse">
            Design system · v0
          </Badge>
        </motion.div>

        <h1 className="mt-5 text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
          <TextEffect as="span" effect="rise" trigger="mount" delay={0.1}>
            Components that feel
          </TextEffect>{" "}
          <span className="relative inline-block whitespace-nowrap">
            <motion.span
              className="bg-linear-to-r from-primary via-chart-3 to-chart-2 bg-size-[200%_100%] bg-clip-text text-transparent"
              initial={{ opacity: 0, y: 18, scale: 0.92, backgroundPosition: "0% 50%" }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                backgroundPosition: reduced ? "0% 50%" : ["0% 50%", "100% 50%", "0% 50%"],
              }}
              transition={{
                default: { ...spring.bouncy, delay: reduced ? 0 : 0.55 },
                backgroundPosition: {
                  duration: 8,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "easeInOut",
                },
              }}
            >
              alive.
            </motion.span>
            {/* A hand-drawn underline that draws itself once the word lands. */}
            <svg
              aria-hidden="true"
              viewBox="0 0 200 20"
              fill="none"
              preserveAspectRatio="none"
              className="absolute -bottom-2 left-0 h-3 w-full overflow-visible sm:-bottom-3 sm:h-4"
            >
              <motion.path
                d="M3 14 C 40 4, 70 4, 100 10 S 165 18, 197 6"
                stroke="var(--primary)"
                strokeWidth={4}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  duration: reduced ? 0 : 0.7,
                  ease: ease.smooth,
                  delay: reduced ? 0 : 0.95,
                }}
              />
            </svg>
          </span>
        </h1>

        <motion.p
          {...enter(0.35)}
          className="mt-6 max-w-2xl text-lg text-pretty text-muted-foreground"
        >
          In Portuguese, an <em>eira</em> is the flat stone floor where grain is threshed and dried
          in the sun, the common ground where the harvest work gets done. Eira is that ground for
          interfaces: a motion-first React design system of{" "}
          <NumberTicker value={componentCount} from={0} className="font-semibold text-foreground" />{" "}
          components and{" "}
          <NumberTicker value={iconCount} from={0} className="font-semibold text-foreground" />{" "}
          animated icons, sharing one set of colour and motion tokens, and it installs into your app
          with the shadcn CLI.
        </motion.p>

        <motion.div {...enter(0.5)} className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="#components">
              Browse components <ArrowDown />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/examples">See examples</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/themes">
              <Palette /> Theme playground
            </Link>
          </Button>
        </motion.div>

        <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {features.map((feature, index) => (
            <motion.li
              key={feature.label}
              {...enter(0.65 + index * 0.08)}
              className="flex items-center gap-2"
            >
              <feature.icon aria-hidden="true" className="size-4 text-primary" />
              {feature.label}
            </motion.li>
          ))}
        </ul>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...spring.smooth, delay: reduced ? 0 : 0.3 }}
      >
        <Collage />
      </motion.div>
    </section>
  );
}
