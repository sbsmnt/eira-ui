"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useAnimate,
  useReducedMotionConfig,
} from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A settings page: the sections listed at the side, rows of controls, and a bar to save.
 *
 *   <SettingsLayout sections={[{ id: "profile", label: "Profile" }, { id: "alerts", label: "Alerts" }]}>
 *     <SettingsSection id="profile" title="Profile" description="What others see.">
 *       <SettingsRow label="Display name"><Input /></SettingsRow>
 *       <SettingsRow label="Show my status" description="To your team only."><Switch /></SettingsRow>
 *     </SettingsSection>
 *     <SettingsSection id="alerts" title="Alerts">…</SettingsSection>
 *     <SettingsSaveBar dirty={changed} onSave={save} onReset={reset} />
 *   </SettingsLayout>
 *
 * The list follows along as you scroll, and clicking glides to a section. For one section at
 * a time, pass `current` and `onCurrentChange` and show only that one. For a page per section,
 * give each an `href` and pass `current`. Where it's narrow, the list becomes a strip on top.
 *
 * A row links its label and description to the control inside it. The save bar slides up when
 * there's something to save, waits while `onSave` does, and says when it's saved. If that
 * fails, it stays and says so. It also asks before someone leaves the page with changes.
 *
 * The list and the sections stop 1.5rem from the top. Under a fixed site header, make that
 * more with `className="[--settings-top:5rem]"`.
 */

type SettingsNavItem = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Its own page. Default `#id`, further down this one. */
  href?: string;
};

function scrollerOf(element: Element) {
  for (let at = element.parentElement; at; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY) && at !== document.body) return at;
  }
  return document.documentElement;
}

/** How far a section is from where it would stop, in pixels. Negative once it's past. */
function distance(section: Element, scroller: Element) {
  const top = scroller === document.documentElement ? 0 : scroller.getBoundingClientRect().top;
  const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  // Sticky things stop inside the padding, so the sections do too and line up with the list.
  const padding = Number.parseFloat(getComputedStyle(scroller).paddingTop) || 0;
  return section.getBoundingClientRect().top - top - padding - margin;
}

/** The section being read. Only looks while `active`. */
function useReading(ids: string[], active: boolean) {
  const key = ids.join("\n");
  const [reading, setReading] = React.useState(ids[0]);
  /** Set while gliding to a section that was clicked, so the list doesn't flicker past others. */
  const gliding = React.useRef(false);

  React.useEffect(() => {
    if (!active) return;
    const look = () => {
      if (gliding.current) return;
      const found = key
        .split("\n")
        .map((id) => document.getElementById(id))
        .filter((section) => section !== null);
      const first = found[0];
      if (!first) return;
      const scroller = scrollerOf(first);
      const atEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      const at =
        // The last ones may be too short to ever reach the top.
        atEnd && scroller.scrollTop > 0
          ? found.at(-1)
          : found.findLast((section) => distance(section, scroller) <= 24);
      setReading((at ?? first).id);
    };
    const stop = () => {
      gliding.current = false;
    };
    look();
    // Scrolling doesn't bubble, but it can be caught on the way down.
    const names = ["scrollend", "wheel", "touchmove"];
    document.addEventListener("scroll", look, { capture: true, passive: true });
    for (const name of names)
      document.addEventListener(name, stop, { capture: true, passive: true });
    return () => {
      document.removeEventListener("scroll", look, { capture: true });
      for (const name of names) document.removeEventListener(name, stop, { capture: true });
    };
  }, [key, active]);

  const glideTo = (id: string, smooth: boolean) => {
    const section = document.getElementById(id);
    if (!section) return false;
    const scroller = scrollerOf(section);
    const by = distance(section, scroller);
    const room = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
    const moves = Math.abs(by > 0 ? Math.min(by, room) : Math.max(by, -scroller.scrollTop)) >= 1;
    setReading(id);
    gliding.current = moves;
    scroller.scrollBy?.({ top: by, behavior: smooth ? "smooth" : "instant" });
    // From here, Tab goes on to the section's first control.
    section.focus({ preventScroll: true });
    return true;
  };

  return [reading, glideTo] as const;
}

type SettingsLayoutProps = React.ComponentProps<"div"> & {
  sections: SettingsNavItem[];
  /** The section or page that's open. Leave it out to follow the scrolling. */
  current?: string;
  /** Called instead of following the link. */
  onCurrentChange?: (id: string) => void;
  /** Names the list for screen readers. Default "Settings". */
  label?: string;
};

function SettingsLayout({
  sections,
  current,
  onCurrentChange,
  label = "Settings",
  className,
  children,
  ...props
}: SettingsLayoutProps) {
  const group = React.useId();
  const reduced = useReducedMotionConfig();
  const list = React.useRef<HTMLUListElement>(null);
  const following = current === undefined;
  const [reading, glideTo] = useReading(
    sections.map(({ id }) => id),
    following,
  );
  const open = current ?? reading;

  // In the strip, keep the open one in view. Only the strip scrolls, never the page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it has to run when the open one changes
  React.useEffect(() => {
    const strip = list.current;
    const item = strip?.querySelector<HTMLElement>("[aria-current]");
    if (!strip || !item || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo?.({
      left: item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2,
      behavior: reduced ? "instant" : "smooth",
    });
  }, [open, reduced]);

  return (
    <div data-slot="settings-layout" className={cn("@container w-full", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 @2xl:grid-cols-[11rem_minmax(0,1fr)] @2xl:gap-10">
        <nav aria-label={label} className="min-w-0">
          <LayoutGroup id={group}>
            <ul
              ref={list}
              className="relative flex gap-1 [scrollbar-width:none] @max-2xl:-m-1 @max-2xl:overflow-x-auto @max-2xl:p-1 @2xl:sticky @2xl:top-(--settings-top,1.5rem) @2xl:flex-col"
            >
              {sections.map(({ id, label: name, icon, href = `#${id}` }) => {
                const chosen = id === open;
                return (
                  <li key={id} className="shrink-0">
                    <a
                      href={href}
                      aria-current={chosen ? (following ? "location" : "page") : undefined}
                      onClick={(event) => {
                        // Leave opening in a new tab to the browser.
                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                          return;
                        if (onCurrentChange) {
                          event.preventDefault();
                          onCurrentChange(id);
                        } else if (href === `#${id}` && glideTo(id, !reduced)) {
                          event.preventDefault();
                        }
                      }}
                      className={cn(
                        "relative flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:shrink-0",
                        "transition-colors duration-(--duration-fast)",
                        chosen ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {chosen && (
                        <motion.span
                          layoutId="open"
                          transition={reduced ? { duration: 0 } : spring.snappy}
                          className="absolute inset-0 rounded-md bg-muted"
                        />
                      )}
                      <span className="relative flex items-center gap-2.5">
                        {icon}
                        {name}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </LayoutGroup>
        </nav>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-10">
          {children}
        </div>
      </div>
    </div>
  );
}

type SettingsSectionProps = Omit<React.ComponentProps<"section">, "title"> & {
  /** The same as in `sections`. */
  id: string;
  title: string;
  description?: React.ReactNode;
  /** The heading's level. Default h2. */
  titleAs?: "h2" | "h3" | "h4";
  /** For what can't be undone, such as deleting the account. */
  danger?: boolean;
};

function SettingsSection({
  id,
  title,
  description,
  titleAs: Title = "h2",
  danger = false,
  className,
  children,
  ...props
}: SettingsSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      tabIndex={-1}
      data-slot="settings-section"
      className={cn(
        "grid scroll-mt-(--settings-top,1.5rem) grid-cols-[minmax(0,1fr)] gap-3 outline-none",
        className,
      )}
      {...props}
    >
      <div className="grid gap-1">
        <Title
          id={`${id}-title`}
          className={cn("text-base font-semibold", danger && "text-destructive")}
        >
          {title}
        </Title>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      <div
        className={cn(
          "divide-y rounded-xl border bg-surface text-surface-foreground",
          danger && "divide-destructive/30 border-destructive/40",
        )}
      >
        {children}
      </div>
    </section>
  );
}

type SettingsRowProps = Omit<React.ComponentProps<typeof Field>, "children"> & {
  label: React.ReactNode;
  description?: React.ReactNode;
  /** The control: a switch, a select, an input or a button. */
  children: React.ReactNode;
  /** Puts the control below the label at its full width, for text and long lists. */
  stacked?: boolean;
};

function SettingsRow({
  label,
  description,
  children,
  stacked = false,
  className,
  ...props
}: SettingsRowProps) {
  return (
    <Field
      data-slot="settings-row"
      className={cn(
        "flex gap-x-6 gap-y-3 p-4",
        stacked ? "flex-col" : "flex-wrap items-center justify-between",
        className,
      )}
      {...props}
    >
      <div className={cn("grid gap-1.5", !stacked && "min-w-0 flex-[1_1_12rem]")}>
        <FieldLabel className="leading-snug">{label}</FieldLabel>
        {description && <FieldDescription>{description}</FieldDescription>}
      </div>
      <div className={cn("min-w-0", !stacked && "flex max-w-full shrink-0 items-center gap-2")}>
        {children}
      </div>
    </Field>
  );
}

type SettingsSaveBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Whether there's something to save. */
  dirty: boolean;
  /** Return a promise, and the bar waits for it. */
  onSave: () => unknown;
  onReset?: () => void;
  /** Default "You have unsaved changes". */
  message?: React.ReactNode;
  /** Ask before leaving the page with changes. Default true. */
  warnOnLeave?: boolean;
};

const SAVED_FOR = 1600;

function SettingsSaveBar({
  dirty,
  onSave,
  onReset,
  message = "You have unsaved changes",
  warnOnLeave = true,
  className,
  ...props
}: SettingsSaveBarProps) {
  const reduced = useReducedMotionConfig();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [status, setStatus] = React.useState<"idle" | "saving" | "saved" | "failed">("idle");
  const saving = status === "saving";
  // Changing something again while it says "Saved" goes straight back to asking.
  const saved = status === "saved" && !dirty;

  React.useEffect(() => {
    if (status !== "saved") return;
    const timer = setTimeout(() => setStatus("idle"), SAVED_FOR);
    return () => clearTimeout(timer);
  }, [status]);

  React.useEffect(() => {
    if (!dirty || !warnOnLeave) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty, warnOnLeave]);

  const save = async () => {
    if (saving) return;
    setStatus("saving");
    try {
      await onSave();
      setStatus("saved");
    } catch {
      setStatus("failed");
      if (!reduced && scope.current) {
        animate(scope.current, { x: [0, -8, 7, -4, 2, 0] }, { duration: 0.4, ease: "easeOut" });
      }
    }
  };

  const text = saved
    ? "Saved"
    : saving
      ? "Saving…"
      : status === "failed"
        ? "That didn't save. Try again."
        : message;

  return (
    <div
      data-slot="settings-save-bar"
      className={cn("pointer-events-none sticky bottom-4 z-10 min-h-px", className)}
      {...props}
    >
      <AnimatePresence initial={false}>
        {(dirty || saving || saved) && (
          <motion.div
            initial={{ opacity: 0, y: reduced ? 0 : 40, scale: reduced ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: reduced ? 0 : 24,
              transition: { duration: duration.base, ease: ease.smooth },
            }}
            transition={spring.smooth}
            className="pointer-events-auto"
          >
            <div
              ref={scope}
              className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-foreground/20 bg-surface py-2 pr-2 pl-4 text-sm text-surface-foreground shadow-lg"
            >
              <p
                role="status"
                className={cn(
                  "flex items-center gap-2 font-medium",
                  status === "failed" && "text-destructive",
                )}
              >
                {saved && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4 text-primary"
                  >
                    <motion.path
                      d="m5 12.5 4.5 4.5L19 7.5"
                      initial={{ pathLength: reduced ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: duration.slow, ease: ease.smooth }}
                    />
                  </svg>
                )}
                {text}
              </p>
              {!saved && (
                <div className="ml-auto flex gap-2">
                  {onReset && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={saving}
                      onClick={() => {
                        setStatus("idle");
                        onReset();
                      }}
                    >
                      Reset
                    </Button>
                  )}
                  <Button size="sm" loading={saving} onClick={() => void save()}>
                    Save
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export {
  SettingsLayout,
  type SettingsLayoutProps,
  type SettingsNavItem,
  SettingsRow,
  type SettingsRowProps,
  SettingsSaveBar,
  type SettingsSaveBarProps,
  SettingsSection,
  type SettingsSectionProps,
};
