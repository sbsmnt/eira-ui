"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A password field with a show/hide button, and a meter with a checklist of rules.
 *
 *   const [password, setPassword] = useState("");
 *   <Field>
 *     <FieldLabel>Password</FieldLabel>
 *     <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} />
 *     <PasswordStrength value={password} />
 *   </Field>
 *
 * PasswordInput is an Input that joins a Field, with an eye button that swaps its icon. The
 * meter's four bars fill and change colour as more rules pass, the strength's name crossfades
 * as it changes, and each rule ticks itself off with a drawn check. Screen readers hear the
 * meter's value, and whether each rule is met. Pass your own `rules` to change the checklist;
 * the strength is the share of them that pass, and nothing until something's typed.
 */

type PasswordRule = {
  label: string;
  test: (password: string) => boolean;
};

const defaultRules: PasswordRule[] = [
  { label: "At least 12 characters", test: (password) => password.length >= 12 },
  {
    label: "Upper and lower case letters",
    test: (password) => /\p{Lu}/u.test(password) && /\p{Ll}/u.test(password),
  },
  { label: "A number", test: (password) => /\d/.test(password) },
  { label: "A symbol", test: (password) => /[^\p{L}\p{N}\s]/u.test(password) },
];

const levels = [
  { name: "Too weak", bar: "bg-destructive", text: "text-destructive" },
  { name: "Weak", bar: "bg-destructive", text: "text-destructive" },
  { name: "Fair", bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" },
  { name: "Good", bar: "bg-lime-500", text: "text-lime-700 dark:text-lime-400" },
  { name: "Strong", bar: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400" },
] as const;

/** How strong a password is, 0–4: the share of rules that pass, as four bars. */
function passwordStrength(password: string, rules: PasswordRule[] = defaultRules) {
  if (!password || rules.length === 0) return 0;
  const passed = rules.filter((rule) => rule.test(password)).length;
  return Math.max(1, Math.round((passed / rules.length) * 4)) as 0 | 1 | 2 | 3 | 4;
}

type PasswordStrengthProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The password to rate. */
  value: string;
  /** The checklist. Defaults to length, mixed case, a number and a symbol. */
  rules?: PasswordRule[];
  /** Hides the checklist, leaving the meter. */
  hideRules?: boolean;
  /** Names for strengths 0–4. */
  labels?: [string, string, string, string, string];
};

function PasswordStrength({
  value,
  rules = defaultRules,
  hideRules = false,
  labels,
  className,
  ...props
}: PasswordStrengthProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const strength = passwordStrength(value, rules);
  const level = levels[strength];
  const name = labels?.[strength] ?? level.name;
  const empty = value.length === 0;

  return (
    <div data-slot="password-strength" className={cn("grid gap-2", className)} {...props}>
      <div className="flex items-center gap-3">
        {/* biome-ignore lint/a11y/useSemanticElements: <meter> can't hold four animated bars */}
        <div
          role="meter"
          aria-label="Password strength"
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={strength}
          aria-valuetext={empty ? "No password yet" : name}
          className="grid flex-1 grid-cols-4 gap-1"
        >
          {[1, 2, 3, 4].map((bar) => (
            <span key={bar} className="h-1.5 overflow-hidden rounded-full bg-muted">
              <motion.span
                className={cn(
                  "block h-full origin-left rounded-full transition-colors duration-(--duration-base)",
                  level.bar,
                )}
                initial={false}
                animate={{ scaleX: strength >= bar ? 1 : 0 }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : // Bars fill one after another, and empty from the end.
                      { ...spring.smooth, delay: strength >= bar ? (bar - 1) * 0.04 : 0 }
                }
              />
            </span>
          ))}
        </div>
        <span className="grid w-16 justify-items-end text-xs font-medium [&>*]:col-start-1 [&>*]:row-start-1">
          <AnimatePresence initial={false}>
            {!empty && (
              <motion.span
                key={name}
                aria-hidden="true"
                className={level.text}
                initial={{ opacity: 0, y: reduced ? 0 : 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduced ? 0 : -4 }}
                transition={{ duration: duration.base, ease: ease.smooth }}
              >
                {name}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </div>

      {!hideRules && (
        <ul aria-label="Password rules" className="grid gap-1 text-xs">
          {rules.map((rule) => {
            const met = !empty && rule.test(value);
            return (
              <li
                key={rule.label}
                className={cn(
                  "flex items-center gap-2 transition-colors duration-(--duration-base)",
                  met ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-(--duration-base)",
                    met ? "border-emerald-500 bg-emerald-500 text-white" : "border-border",
                  )}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3" fill="none">
                    <motion.path
                      d="M5 12.5 10 17.5 19 7"
                      stroke="currentColor"
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={false}
                      animate={{ pathLength: met ? 1 : 0, opacity: met ? 1 : 0 }}
                      transition={
                        reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.smooth }
                      }
                    />
                  </svg>
                </span>
                {rule.label}
                <span className="sr-only">{met ? ", met" : ", not met"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

type PasswordInputProps = Omit<InputProps, "type" | "endIcon"> & {
  /** Labels for the eye button. */
  showLabel?: string;
  hideLabel?: string;
};

function PasswordInput({
  showLabel = "Show password",
  hideLabel = "Hide password",
  autoComplete = "current-password",
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false);
  const reduced = Boolean(useReducedMotionConfig());
  return (
    <Input
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      spellCheck={false}
      endIcon={
        <button
          type="button"
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          disabled={props.disabled}
          onClick={() => setVisible((shown) => !shown)}
          className="grid size-7 cursor-pointer place-items-center overflow-hidden rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
        >
          <span className="grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
            <AnimatePresence initial={false}>
              <motion.span
                key={visible ? "hide" : "show"}
                initial={reduced ? { opacity: 0 } : { opacity: 0, rotate: -45, scale: 0.6 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, rotate: 45, scale: 0.6 }}
                transition={spring.snappy}
                className="grid place-items-center"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
                  <circle cx="12" cy="12" r="3" />
                  {visible && <path d="m3 3 18 18" />}
                </svg>
              </motion.span>
            </AnimatePresence>
          </span>
        </button>
      }
      {...props}
    />
  );
}

export type { PasswordInputProps, PasswordRule, PasswordStrengthProps };
export { defaultRules as passwordRules, PasswordInput, PasswordStrength, passwordStrength };
