"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A strip across the top of the page for news: a release, an offer, planned downtime.
 *
 *   <AnnouncementBanner storageKey="dark-mode-launch">
 *     Dark mode is here. <a href="/changelog">See what's new</a>
 *   </AnnouncementBanner>
 *
 *   <AnnouncementBanner messages={[<>Free delivery this week</>, <>New arrivals</>]} />
 *
 * With `storageKey` it remembers that someone closed it. Use a new key for the next
 * announcement, and it shows again. It then opens once the page has loaded, since only the
 * browser knows whether it was closed. Set `dismissible={false}` for news people must see.
 *
 * Several `messages` take turns. They wait while the pointer or the focus is on the banner,
 * and stop for good once someone uses the arrows, or if they prefer less motion. Put a
 * `<BannerCountdown to={date} />` in a message to count down to something.
 */

const announcementBannerVariants = cva(
  [
    "relative flex min-h-11 items-center gap-2 px-3 py-2 text-sm",
    "[&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_a]:rounded-sm [&_a]:outline-none [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-current",
  ],
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground",
        neutral: "border-b bg-surface text-surface-foreground",
        // Mixed towards the text colour, which keeps the contrast in both themes.
        gradient:
          "bg-[linear-gradient(100deg,var(--primary),color-mix(in_oklab,var(--primary),var(--foreground)_40%),var(--primary))] text-primary-foreground",
        warning: "bg-amber-400 text-amber-950",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

function wasClosed(key: string) {
  try {
    return localStorage.getItem(`banner:${key}`) !== null;
  } catch {
    // Storage can be switched off. Better to show it again than not at all.
    return false;
  }
}

function rememberClosed(key: string) {
  try {
    localStorage.setItem(`banner:${key}`, "closed");
  } catch {}
}

function BannerButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-80 outline-none",
        "[transition:scale_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-fast),opacity_var(--duration-fast)]",
        "hover:bg-current/15 hover:opacity-100 active:scale-90 motion-reduce:active:scale-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-current",
        className,
      )}
      {...props}
    />
  );
}

function BannerIcon({ d }: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d={d} />
    </svg>
  );
}

type AnnouncementBannerProps = Omit<React.ComponentProps<"section">, "children"> &
  VariantProps<typeof announcementBannerVariants> & {
    /** The announcement. For several, use `messages`. */
    children?: React.ReactNode;
    /** Several announcements, which take turns. */
    messages?: React.ReactNode[];
    /** Seconds each message stays. Default 6. */
    interval?: number;
    /** Something before the message, such as an icon. */
    icon?: React.ReactNode;
    /** Whether it can be closed. Default true. */
    dismissible?: boolean;
    /** Remembers under this name that it was closed. */
    storageKey?: string;
    /** Called once it has folded away. */
    onDismiss?: () => void;
    /** What screen readers call it. Default "Announcement". */
    label?: string;
  };

function AnnouncementBanner({
  children,
  messages,
  interval = 6,
  icon,
  variant,
  dismissible = true,
  storageKey,
  onDismiss,
  label = "Announcement",
  className,
  ...props
}: AnnouncementBannerProps) {
  const reduced = useReducedMotionConfig();
  const all = messages?.length ? messages : [children];
  const count = all.length;
  const [open, setOpen] = React.useState(storageKey === undefined);
  const [[index, direction], setTurn] = React.useState<[number, 1 | -1]>([0, 1]);
  const [held, setHeld] = React.useState(false);
  const [steered, setSteered] = React.useState(false);
  const shown = index % count;

  React.useEffect(() => {
    if (storageKey !== undefined) setOpen(!wasClosed(storageKey));
  }, [storageKey]);

  const turning = open && count > 1 && !held && !steered && !reduced;
  React.useEffect(() => {
    if (!turning) return;
    const timer = setInterval(() => setTurn(([at]) => [(at + 1) % count, 1]), interval * 1000);
    return () => clearInterval(timer);
  }, [turning, count, interval]);

  const move = (by: 1 | -1) => {
    setSteered(true);
    setTurn([(shown + by + count) % count, by]);
  };
  const close = () => {
    if (storageKey !== undefined) rememberClosed(storageKey);
    setOpen(false);
  };

  return (
    <AnimatePresence initial={false} onExitComplete={onDismiss}>
      {open && (
        <motion.div
          initial={{ height: 0 }}
          animate={{ height: "auto" }}
          exit={{ height: 0 }}
          transition={{ duration: duration.slow, ease: ease.smooth }}
          className="overflow-hidden"
        >
          <section
            aria-label={label}
            data-slot="announcement-banner"
            data-variant={variant ?? "primary"}
            onPointerEnter={() => setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            className={cn(announcementBannerVariants({ variant }), className)}
            {...props}
          >
            {/* As wide as the buttons on the other side, so the message is in the middle. */}
            {dismissible && <span aria-hidden="true" className="w-7 shrink-0 max-sm:hidden" />}
            <div className="flex min-w-0 flex-1 items-center justify-center gap-1">
              {count > 1 && (
                <BannerButton aria-label="Previous announcement" onClick={() => move(-1)}>
                  <BannerIcon d="m15 18-6-6 6-6" />
                </BannerButton>
              )}
              <div
                // Read out when someone changes it, not every few seconds.
                aria-live={steered ? "polite" : "off"}
                className={cn(
                  "grid min-w-0 items-center overflow-hidden text-center text-balance [&>*]:col-start-1 [&>*]:row-start-1",
                  count > 1 && "flex-1 sm:max-w-2xl",
                )}
              >
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={shown}
                    custom={direction}
                    variants={{
                      enter: (way: number) => ({ opacity: 0, y: reduced ? 0 : way * 16 }),
                      rest: { opacity: 1, y: 0 },
                      leave: (way: number) => ({ opacity: 0, y: reduced ? 0 : way * -16 }),
                    }}
                    initial="enter"
                    animate="rest"
                    exit="leave"
                    transition={spring.smooth}
                    className="flex items-center justify-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0"
                  >
                    {icon}
                    <span className="min-w-0">{all[shown]}</span>
                  </motion.div>
                </AnimatePresence>
              </div>
              {count > 1 && (
                <BannerButton aria-label="Next announcement" onClick={() => move(1)}>
                  <BannerIcon d="m9 18 6-6-6-6" />
                </BannerButton>
              )}
            </div>
            {dismissible && (
              <BannerButton aria-label={`Close ${label.toLowerCase()}`} onClick={close}>
                <BannerIcon d="M18 6 6 18M6 6l12 12" />
              </BannerButton>
            )}
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const UNITS = [
  ["d", 86_400],
  ["h", 3600],
  ["m", 60],
  ["s", 1],
] as const;

type BannerCountdownProps = Omit<React.ComponentProps<"span">, "children"> & {
  to: Date | number;
  /** Shown when the time is up. Default "Now". */
  children?: React.ReactNode;
  /** Called when it gets to zero. */
  onEnd?: () => void;
};

/** The time left until a moment. Each number rolls over as it changes. */
function BannerCountdown({
  to,
  children = "Now",
  onEnd,
  className,
  ...props
}: BannerCountdownProps) {
  const reduced = useReducedMotionConfig();
  const end = Number(to);
  // Null until it's in the browser: the server's clock would be seconds behind.
  const [left, setLeft] = React.useState<number | null>(null);
  const ended = React.useRef(onEnd);
  React.useEffect(() => {
    ended.current = onEnd;
  });

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const ms = end - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      // On the next whole second, so it never skips one.
      if (ms > 0) timer = setTimeout(tick, ms % 1000 || 1000);
      else ended.current?.();
    };
    tick();
    return () => clearTimeout(timer);
  }, [end]);

  if (left === 0) return <span className={className}>{children}</span>;

  const days = (left ?? 0) >= 86_400;
  return (
    <span
      role="timer"
      data-slot="banner-countdown"
      className={cn("inline-flex gap-1 align-bottom font-medium tabular-nums", className)}
      {...props}
    >
      {UNITS.filter(([unit]) => days || unit !== "d").map(([unit, size], index) => {
        const value = Math.floor((left ?? 0) / size);
        const text =
          left === null
            ? "––"
            : String(days && index === 0 ? value : value % (unit === "h" ? 24 : 60)).padStart(
                unit === "d" ? 1 : 2,
                "0",
              );
        return (
          <span key={unit} className="inline-flex">
            <span className="inline-grid overflow-hidden [&>*]:col-start-1 [&>*]:row-start-1">
              <AnimatePresence initial={false}>
                <motion.span
                  key={text}
                  initial={{ opacity: 0, y: reduced ? 0 : "-80%" }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reduced ? 0 : "80%" }}
                  transition={{ duration: duration.slow, ease: ease.smooth }}
                >
                  {text}
                </motion.span>
              </AnimatePresence>
            </span>
            {unit}
          </span>
        );
      })}
    </span>
  );
}

export {
  AnnouncementBanner,
  type AnnouncementBannerProps,
  announcementBannerVariants,
  BannerCountdown,
  type BannerCountdownProps,
};
