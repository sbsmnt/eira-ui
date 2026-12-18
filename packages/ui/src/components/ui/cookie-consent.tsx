"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Asks which cookies someone agrees to, remembers the answer, and lets the rest of the page
 * wait for it.
 *
 *   <CookieConsent policyHref="/cookies" />
 *
 *   const { allows, openSettings } = useCookieConsent();
 *   useEffect(() => { if (allows("analytics")) startAnalytics(); }, [allows]);
 *   <button onClick={openSettings}>Cookie settings</button>
 *
 *   <ConsentGate category="marketing" title="A video from elsewhere">
 *     <iframe … />
 *   </ConsentGate>
 *
 * Nothing optional is on until someone turns it on, and saying no is as easy as saying yes: both
 * buttons look the same. It asks again after `days`, or when you change `version` because what
 * you collect has changed. Until then the last answer stands.
 *
 * It records the answer, but can't block anything by itself. Start your scripts only once
 * `allows` says so. Whether this is enough for the law where you are is for your lawyer.
 */

type CookieCategory = {
  id: string;
  label: string;
  description?: React.ReactNode;
  /** Always on, such as what keeps people signed in. */
  required?: boolean;
};

type CookieChoices = Record<string, boolean>;

type Answer = { version: string; at: number; choices: CookieChoices };

const defaultCategories: CookieCategory[] = [
  {
    id: "necessary",
    label: "Necessary",
    description: "Keep you signed in and the site working.",
    required: true,
  },
  {
    id: "preferences",
    label: "Preferences",
    description: "Remember choices, such as your language.",
  },
  {
    id: "analytics",
    label: "Statistics",
    description: "Count visits, so we know what to improve.",
  },
  {
    id: "marketing",
    label: "Marketing",
    description: "Show videos and ads from other companies.",
  },
];

/* -------------------------------------------------------------------------------------------- */
/* Remembering                                                                                  */
/* -------------------------------------------------------------------------------------------- */

const KEY = "cookie-consent";
const CHANGED = "cookie-consent:change";
const OPEN = "cookie-consent:open";
const nowhere = new Map<string, string>();

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? nowhere.get(key) ?? null;
  } catch {
    // Storage can be switched off. Then the answer lasts as long as the page.
    return nowhere.get(key) ?? null;
  }
}

function save(key: string, answer: Answer) {
  const text = JSON.stringify(answer);
  nowhere.set(key, text);
  try {
    localStorage.setItem(key, text);
  } catch {}
  window.dispatchEvent(new CustomEvent(CHANGED));
}

function parse(text: string | null): Answer | null {
  if (!text) return null;
  try {
    const answer = JSON.parse(text);
    return typeof answer?.choices === "object" && answer.choices !== null ? answer : null;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  // Answered in another tab.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The saved answer: undefined on the server, and null before there is one. */
function useAnswer(key: string) {
  const text = React.useSyncExternalStore(
    subscribe,
    () => read(key),
    () => undefined,
  );
  return React.useMemo(() => (text === undefined ? undefined : parse(text)), [text]);
}

/**
 * What someone has agreed to, and ways to change it. `choices` is null until they answer, when
 * `allows` is false for everything.
 */
function useCookieConsent(storageKey = KEY) {
  const answer = useAnswer(storageKey);
  const choices = answer?.choices ?? null;
  const allows = React.useCallback((category: string) => choices?.[category] === true, [choices]);
  const openSettings = React.useCallback(
    () => window.dispatchEvent(new CustomEvent(OPEN, { detail: storageKey })),
    [storageKey],
  );
  /** Changes one category, and leaves the rest as they were. */
  const setChoice = React.useCallback(
    (category: string, allowed: boolean) => {
      const now = parse(read(storageKey));
      save(storageKey, {
        // No version until the question itself is answered, so it's still asked.
        version: now?.version ?? "",
        at: now?.at ?? Date.now(),
        choices: { ...now?.choices, [category]: allowed },
      });
    },
    [storageKey],
  );
  return { choices, allows, openSettings, setChoice };
}

/* -------------------------------------------------------------------------------------------- */
/* Asking                                                                                       */
/* -------------------------------------------------------------------------------------------- */

type CookieConsentProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  /** Default necessary, preferences, statistics and marketing. */
  categories?: CookieCategory[];
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Adds a link to your cookie policy. */
  policyHref?: string;
  /** A card in the corner, or a bar along the bottom. Default "card". */
  variant?: "card" | "bar";
  /** Runs with every answer, including a changed one. */
  onAnswer?: (choices: CookieChoices) => void;
  /** Change it when what you collect changes, and it asks again. Default "1". */
  version?: string;
  /** How long an answer lasts, in days. Default 180. */
  days?: number;
  /** Where the answer is kept in localStorage. Default "cookie-consent". */
  storageKey?: string;
};

function CookieConsent({
  categories = defaultCategories,
  title = "Can we use cookies?",
  description = "Some keep this site working. The others are up to you, and you can change your mind later.",
  policyHref,
  variant = "card",
  onAnswer,
  version = "1",
  days = 180,
  storageKey = KEY,
  className,
  ...props
}: CookieConsentProps) {
  const reduced = useReducedMotionConfig();
  const answer = useAnswer(storageKey);
  const heading = React.useId();
  const [reopened, setReopened] = React.useState(false);
  const [choosing, setChoosing] = React.useState(false);
  const [draft, setDraft] = React.useState<CookieChoices>({});
  const box = React.useRef<HTMLElement>(null);
  const cameFrom = React.useRef<HTMLElement | null>(null);

  // Only known in the browser, so the server sends nothing and it slides in afterwards.
  const [now, setNow] = React.useState<number | null>(null);
  React.useEffect(() => setNow(Date.now()), []);
  const stale =
    !answer ||
    answer.version !== version ||
    (now !== null && now - answer.at > days * 24 * 60 * 60 * 1000);
  const open = answer !== undefined && now !== null && (reopened || stale);

  const saved = React.useRef(answer);
  saved.current = answer;
  React.useEffect(() => {
    const onOpen = (event: Event) => {
      if ((event as CustomEvent).detail !== storageKey) return;
      cameFrom.current = document.activeElement as HTMLElement | null;
      setDraft(saved.current?.choices ?? {});
      setChoosing(true);
      setReopened(true);
      requestAnimationFrame(() => box.current?.focus());
    };
    window.addEventListener(OPEN, onOpen);
    return () => window.removeEventListener(OPEN, onOpen);
  }, [storageKey]);

  const close = () => {
    setReopened(false);
    setChoosing(false);
    cameFrom.current?.focus();
    cameFrom.current = null;
  };
  const reply = (pick: (category: CookieCategory) => boolean) => {
    const choices = Object.fromEntries(
      categories.map((category) => [category.id, Boolean(category.required) || pick(category)]),
    );
    const at = Date.now();
    save(storageKey, { version, at, choices });
    setNow(at);
    onAnswer?.(choices);
    close();
  };

  const bar = variant === "bar";
  return (
    <AnimatePresence>
      {open && (
        <motion.section
          ref={box}
          // Not a dialog: the page stays usable, and the focus where it was.
          aria-labelledby={heading}
          tabIndex={-1}
          data-slot="cookie-consent"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 32 }}
          transition={spring.smooth}
          onKeyDown={(event) => {
            // Escape never counts as an answer. It only leaves settings someone opened.
            if (event.key === "Escape" && reopened && !stale) close();
          }}
          className={cn(
            "fixed z-40 max-h-[calc(100dvh-2rem)] overflow-y-auto border bg-surface text-sm text-surface-foreground shadow-xl outline-none",
            bar
              ? "inset-x-0 bottom-0 border-x-0 border-b-0 px-4 py-4 sm:px-6"
              : "right-4 bottom-4 left-4 rounded-xl p-5 sm:right-auto sm:w-96",
            className,
          )}
          {...(props as React.ComponentProps<typeof motion.section>)}
        >
          <div
            className={cn(
              "grid gap-4",
              bar &&
                "mx-auto max-w-5xl md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-8",
            )}
          >
            <div className="grid gap-1.5">
              <h2 id={heading} className="font-semibold">
                {title}
              </h2>
              <p className="text-pretty text-muted-foreground">
                {description}
                {policyHref && (
                  <>
                    {" "}
                    <a
                      href={policyHref}
                      className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Read more
                    </a>
                  </>
                )}
              </p>
            </div>

            <AnimatePresence initial={false}>
              {choosing && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={reduced ? { duration: 0 } : spring.smooth}
                  className={cn(
                    "-mx-1 overflow-hidden px-1",
                    bar && "md:col-span-2 md:row-start-2",
                  )}
                >
                  <ul
                    className={cn(
                      "grid divide-y border-y",
                      bar && "md:grid-cols-2 md:gap-x-8 md:divide-y-0",
                    )}
                  >
                    {categories.map((category) => {
                      const name = `${heading}-${category.id}`;
                      return (
                        <li key={category.id} className="flex items-start gap-4 py-3">
                          <div className="grid min-w-0 flex-1 gap-0.5">
                            {category.required ? (
                              <span className="font-medium">{category.label}</span>
                            ) : (
                              <label htmlFor={name} className="font-medium">
                                {category.label}
                              </label>
                            )}
                            {category.description && (
                              <p id={`${name}-about`} className="text-xs text-muted-foreground">
                                {category.description}
                              </p>
                            )}
                          </div>
                          {category.required ? (
                            <span className="text-xs text-muted-foreground">Always on</span>
                          ) : (
                            <Switch
                              id={name}
                              size="sm"
                              aria-describedby={category.description ? `${name}-about` : undefined}
                              checked={draft[category.id] === true}
                              onCheckedChange={(on) => setDraft({ ...draft, [category.id]: on })}
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>

            <div className={cn("flex flex-wrap gap-2", bar && "md:flex-nowrap")}>
              {/* The same look for both, so neither answer is the easy one. */}
              <Button size="sm" className="flex-1" onClick={() => reply(() => false)}>
                Only necessary
              </Button>
              <Button size="sm" className="flex-1" onClick={() => reply(() => true)}>
                Accept all
              </Button>
              {choosing ? (
                <Button
                  size="sm"
                  variant="outline"
                  className={cn("w-full", bar && "md:w-auto")}
                  onClick={() => reply(({ id }) => draft[id] === true)}
                >
                  Save my choices
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-expanded={false}
                  className={cn("w-full", bar && "md:w-auto")}
                  onClick={() => {
                    setDraft(answer?.choices ?? {});
                    setChoosing(true);
                  }}
                >
                  Let me choose
                </Button>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Waiting for it                                                                               */
/* -------------------------------------------------------------------------------------------- */

type ConsentGateProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** The id of the category it needs. */
  category: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Default "Allow and show". */
  allowLabel?: string;
  storageKey?: string;
};

/** Holds something back, such as a video from elsewhere, until its cookies are allowed. */
function ConsentGate({
  category,
  title = "This comes from another site",
  description = "Showing it lets that site use its own cookies.",
  allowLabel = "Allow and show",
  storageKey = KEY,
  className,
  children,
  ...props
}: ConsentGateProps) {
  const { allows, setChoice } = useCookieConsent(storageKey);
  const inside = React.useRef<HTMLDivElement>(null);
  if (allows(category)) {
    return (
      <div
        ref={inside}
        tabIndex={-1}
        data-slot="consent-gate"
        className={cn("outline-none", className)}
        {...props}
      >
        {children}
      </div>
    );
  }
  return (
    <div
      data-slot="consent-gate"
      className={cn(
        "grid min-h-48 place-content-center justify-items-center gap-3 rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm",
        className,
      )}
      {...props}
    >
      <div className="grid max-w-xs gap-1">
        <p className="font-medium">{title}</p>
        <p className="text-pretty text-muted-foreground">{description}</p>
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setChoice(category, true);
          requestAnimationFrame(() => inside.current?.focus());
        }}
      >
        {allowLabel}
      </Button>
    </div>
  );
}

export {
  ConsentGate,
  type ConsentGateProps,
  type CookieCategory,
  type CookieChoices,
  CookieConsent,
  type CookieConsentProps,
  useCookieConsent,
};
