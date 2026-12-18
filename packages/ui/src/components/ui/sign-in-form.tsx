"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { OTPInput } from "@/components/ui/otp-input";
import {
  PasswordInput,
  PasswordStrength,
  passwordStrength,
} from "@/components/ui/password-strength";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Signing in and signing up, with a password, a code by email, a passkey or another account.
 *
 *   <SignInForm
 *     title="Welcome back"
 *     onSignIn={async ({ email, password }) => {
 *       const ok = await signIn(email, password);
 *       if (!ok) return "That email and password don't match.";
 *       router.push("/");
 *     }}
 *     onSignUp={createAccount}
 *     onForgotPassword={sendResetLink}
 *   />
 *
 * It offers what you handle: give it `onSendCode` and `onVerifyCode` for codes, `onPasskey` for
 * passkeys, `providers` and `onProvider` for other accounts. Leave out `onSignIn` and there are
 * no passwords at all.
 *
 * Every handler can be async. Return some text to show it as the problem, or throw for a
 * general one. Anything else means it worked. The fields are marked up for password managers,
 * and asking for a new password never says whether an account exists.
 */

/** Text is shown as the problem. Anything else means it worked. */
type SignInResult = unknown;

type SignInProvider = {
  id: string;
  /** Its name, as in "Continue with Harbour". */
  label: string;
  icon?: React.ReactNode;
};

type View = "sign-in" | "sign-up" | "code" | "forgot" | "sent" | "done";

type SignInFormProps = Omit<React.ComponentProps<"div">, "title"> & {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Above the title. */
  logo?: React.ReactNode;
  /** Which side to start on. Default "sign-in". */
  defaultMode?: "sign-in" | "sign-up";
  onSignIn?: (details: { email: string; password: string }) => SignInResult;
  onSignUp?: (details: { name: string; email: string; password: string }) => SignInResult;
  /** Sends a code to the address. Needs `onVerifyCode`. */
  onSendCode?: (email: string) => SignInResult;
  onVerifyCode?: (details: { email: string; code: string }) => SignInResult;
  /** How many digits the code has. Default 6. */
  codeLength?: number;
  /** Sends a link to choose a new password. */
  onForgotPassword?: (email: string) => SignInResult;
  onPasskey?: () => SignInResult;
  providers?: SignInProvider[];
  onProvider?: (id: string) => SignInResult;
  /** The id of the provider they used before, or "passkey". It's marked, to save a guess. */
  lastUsed?: string;
  /** How strong a new password has to be, from 0 to 4. Default 3. */
  minStrength?: 0 | 1 | 2 | 3 | 4;
  /** Shown once they're in, until you take them somewhere. Default "You're in". */
  doneTitle?: React.ReactNode;
  /** Under the form, such as a link to the terms. */
  children?: React.ReactNode;
};

const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const WAIT = 30;

type Problem = { at: "name" | "email" | "password" | "code" | "form"; text: string };

function SignInForm({
  title,
  description,
  logo,
  defaultMode = "sign-in",
  onSignIn,
  onSignUp,
  onSendCode,
  onVerifyCode,
  codeLength = 6,
  onForgotPassword,
  onPasskey,
  providers = [],
  onProvider,
  lastUsed,
  minStrength = 3,
  doneTitle = "You're in",
  children,
  className,
  ...props
}: SignInFormProps) {
  const reduced = useReducedMotionConfig();
  const [view, setView] = React.useState<View>(defaultMode);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [code, setCode] = React.useState("");
  const [problem, setProblem] = React.useState<Problem | null>(null);
  /** Which button is working, so only that one spins. */
  const [busy, setBusy] = React.useState<string | null>(null);
  const [wait, setWait] = React.useState(0);
  const root = React.useRef<HTMLDivElement>(null);
  const moved = React.useRef(false);
  const working = React.useRef(false);

  const codes = Boolean(onSendCode && onVerifyCode);
  const passwords = Boolean(onSignIn);
  const address = email.trim();

  React.useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const go = (next: View) => {
    moved.current = true;
    setProblem(null);
    setCode("");
    setPassword("");
    setView(next);
  };

  // The button that was pressed is gone, so the focus goes to what's next. Not at the start,
  // which would scroll the page to the form.
  React.useEffect(() => {
    if (!moved.current) return;
    const panel = root.current?.querySelector<HTMLElement>(`[data-view="${view}"]`);
    const empty = [...(panel?.querySelectorAll("input") ?? [])].find((input) => !input.value);
    (empty ?? panel?.querySelector<HTMLElement>("[data-title]"))?.focus();
  }, [view]);

  const showProblem = (next: Problem) => {
    setProblem(next);
    if (next.at !== "form") {
      root.current?.querySelector<HTMLInputElement>(`input[name="${next.at}"]`)?.focus();
    }
  };

  /** Does something, with one at a time, and says whether it worked. */
  const run = async (key: string, at: Problem["at"], action: () => SignInResult) => {
    if (working.current) return false;
    working.current = true;
    setBusy(key);
    setProblem(null);
    try {
      const result = await action();
      if (typeof result !== "string") return true;
      showProblem({ at, text: result });
    } catch {
      showProblem({ at: "form", text: "Something went wrong. Try again." });
    } finally {
      working.current = false;
      setBusy(null);
    }
    return false;
  };

  const checkEmail = () => {
    if (EMAIL.test(address)) return true;
    showProblem({
      at: "email",
      text: address ? "That doesn't look like an email address." : "Enter your email.",
    });
    return false;
  };

  const sendCode = async (key = "code") => {
    if (!checkEmail()) return;
    if (await run(key, view === "code" ? "form" : "email", () => onSendCode?.(address))) {
      setWait(WAIT);
      if (view === "code") setCode("");
      else go("code");
    }
  };

  const verify = async (value: string) => {
    if (value.length < codeLength) {
      return showProblem({ at: "code", text: `Enter all ${codeLength} digits.` });
    }
    if (await run("submit", "code", () => onVerifyCode?.({ email: address, code: value }))) {
      go("done");
    } else {
      // Ready for another try.
      setCode("");
    }
  };

  const submit = async () => {
    if (view === "code") return verify(code);
    if (view === "sign-up" && !name.trim()) {
      return showProblem({ at: "name", text: "Enter your name." });
    }
    if (!checkEmail()) return;
    if (view === "forgot") {
      if (await run("submit", "email", () => onForgotPassword?.(address))) go("sent");
      return;
    }
    if (view === "sign-in" && !passwords) return sendCode("submit");
    if (!password) return showProblem({ at: "password", text: "Enter your password." });
    if (view === "sign-up") {
      if (passwordStrength(password) < minStrength) {
        return showProblem({ at: "password", text: "Make your password a little stronger." });
      }
      const details = { name: name.trim(), email: address, password };
      if (await run("submit", "email", () => onSignUp?.(details))) go("done");
    } else if (await run("submit", "password", () => onSignIn?.({ email: address, password }))) {
      go("done");
    }
  };

  const errorAt = (at: Problem["at"]) => (problem?.at === at ? problem.text : "");
  const clear = () => setProblem(null);
  const others = view === "sign-in" || view === "sign-up";
  const another =
    others && ((providers.length > 0 && onProvider) || (onPasskey && view === "sign-in"));

  const emailField = (
    <Field invalid={Boolean(errorAt("email"))}>
      <FieldLabel>Email</FieldLabel>
      <Input
        type="email"
        name="email"
        value={email}
        // "webauthn" lets the browser offer a passkey as you start typing.
        autoComplete={onPasskey && view === "sign-in" ? "username webauthn" : "username"}
        autoCapitalize="none"
        spellCheck={false}
        onChange={(event) => {
          setEmail(event.target.value);
          clear();
        }}
      />
      <FieldError>{errorAt("email")}</FieldError>
    </Field>
  );

  const heading = {
    "sign-in": title ?? "Sign in",
    "sign-up": "Create your account",
    code: "Check your email",
    forgot: "Forgot your password?",
    sent: "Check your email",
    done: doneTitle,
  }[view];
  const below = {
    "sign-in": description,
    "sign-up": null,
    code: (
      <>
        We sent a code to <Address>{address}</Address>.
      </>
    ),
    forgot: "We'll email you a link to choose a new one.",
    sent: (
      <>
        If there's an account for <Address>{address}</Address>, a link to choose a new password is
        on its way.
      </>
    ),
    done: null,
  }[view];

  return (
    <div
      ref={root}
      data-slot="sign-in-form"
      className={cn("grid w-full max-w-sm gap-6", className)}
      {...props}
    >
      {logo}
      <Resizing>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={view}
            data-view={view}
            initial={{ opacity: 0, x: reduced ? 0 : 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{
              opacity: 0,
              x: reduced ? 0 : -24,
              transition: { duration: duration.fast, ease: ease.smooth },
            }}
            transition={spring.smooth}
            className="grid w-full gap-5"
          >
            <div className={cn("grid gap-1.5", view === "done" && "justify-items-center py-6")}>
              {view === "done" && <DoneMark reduced={Boolean(reduced)} />}
              <h2
                data-title=""
                tabIndex={-1}
                className="text-xl font-semibold tracking-tight outline-none"
              >
                {heading}
              </h2>
              {below && <p className="text-sm text-pretty text-muted-foreground">{below}</p>}
            </div>

            {another && (
              <>
                <div className="grid gap-2">
                  {onProvider &&
                    providers.map((provider) => (
                      <Button
                        key={provider.id}
                        variant="outline"
                        className="relative w-full"
                        loading={busy === provider.id}
                        disabled={busy !== null && busy !== provider.id}
                        onClick={async () => {
                          if (await run(provider.id, "form", () => onProvider(provider.id))) {
                            go("done");
                          }
                        }}
                      >
                        {provider.icon}
                        Continue with {provider.label}
                        {lastUsed === provider.id && <LastUsed />}
                      </Button>
                    ))}
                  {onPasskey && view === "sign-in" && (
                    <Button
                      variant="outline"
                      className="relative w-full"
                      loading={busy === "passkey"}
                      disabled={busy !== null && busy !== "passkey"}
                      onClick={async () => {
                        if (await run("passkey", "form", onPasskey)) go("done");
                      }}
                    >
                      <KeyIcon />
                      Use a passkey
                      {lastUsed === "passkey" && <LastUsed />}
                    </Button>
                  )}
                </div>
                {(passwords || codes || view === "sign-up") && (
                  <div className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                    or
                  </div>
                )}
              </>
            )}

            {(view === "code" ||
              view === "forgot" ||
              view === "sign-up" ||
              (view === "sign-in" && (passwords || codes))) && (
              <form
                noValidate
                aria-label={typeof heading === "string" ? heading : "Sign in"}
                className="grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                {view === "code" ? (
                  <Field invalid={Boolean(errorAt("code"))}>
                    <FieldLabel className="sr-only">Code from your email</FieldLabel>
                    <OTPInput
                      name="code"
                      length={codeLength}
                      value={code}
                      onValueChange={(next) => {
                        setCode(next);
                        clear();
                      }}
                      onComplete={(next) => void verify(next)}
                    />
                    <FieldError>{errorAt("code")}</FieldError>
                  </Field>
                ) : (
                  <>
                    {view === "sign-up" && (
                      <Field invalid={Boolean(errorAt("name"))}>
                        <FieldLabel>Name</FieldLabel>
                        <Input
                          name="name"
                          value={name}
                          autoComplete="name"
                          onChange={(event) => {
                            setName(event.target.value);
                            clear();
                          }}
                        />
                        <FieldError>{errorAt("name")}</FieldError>
                      </Field>
                    )}
                    {emailField}
                    {(view === "sign-up" || (view === "sign-in" && passwords)) && (
                      <Field invalid={Boolean(errorAt("password"))}>
                        <div className="flex items-center justify-between gap-3">
                          <FieldLabel>Password</FieldLabel>
                          {view === "sign-in" && onForgotPassword && (
                            <TextButton onClick={() => go("forgot")}>Forgot it?</TextButton>
                          )}
                        </div>
                        <PasswordInput
                          name="password"
                          value={password}
                          autoComplete={view === "sign-up" ? "new-password" : "current-password"}
                          onChange={(event) => {
                            setPassword(event.target.value);
                            clear();
                          }}
                        />
                        <FieldError>{errorAt("password")}</FieldError>
                        {view === "sign-up" && <PasswordStrength value={password} />}
                      </Field>
                    )}
                  </>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  loading={busy === "submit"}
                  disabled={busy !== null && busy !== "submit"}
                >
                  {view === "sign-up"
                    ? "Create account"
                    : view === "forgot"
                      ? "Send the link"
                      : view === "code" || !passwords
                        ? "Continue"
                        : "Sign in"}
                </Button>
                {view === "sign-in" && passwords && codes && (
                  <Button
                    variant="ghost"
                    className="w-full"
                    loading={busy === "code"}
                    disabled={busy !== null && busy !== "code"}
                    onClick={() => void sendCode()}
                  >
                    Email me a code instead
                  </Button>
                )}
              </form>
            )}

            <div aria-live="polite" className="empty:hidden">
              {errorAt("form") && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {errorAt("form")}
                </p>
              )}
            </div>

            {view === "code" && (
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <TextButton onClick={() => go("sign-in")}>Use another email</TextButton>
                {wait > 0 ? (
                  <span className="tabular-nums">Send again in {wait}s</span>
                ) : (
                  <TextButton disabled={busy !== null} onClick={() => void sendCode("again")}>
                    Send it again
                  </TextButton>
                )}
              </div>
            )}
            {(view === "forgot" || view === "sent") && (
              <TextButton onClick={() => go("sign-in")}>Back to signing in</TextButton>
            )}
            {others && onSignUp && (
              <p className="text-center text-sm text-muted-foreground">
                {view === "sign-in" ? "New here? " : "Already have an account? "}
                <TextButton onClick={() => go(view === "sign-in" ? "sign-up" : "sign-in")}>
                  {view === "sign-in" ? "Create an account" : "Sign in"}
                </TextButton>
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </Resizing>
      {children && view !== "done" && (
        <div className="text-center text-xs text-pretty text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-foreground">
          {children}
        </div>
      )}
    </div>
  );
}

/** Glides to the height of what's inside, as one view gives way to another. */
function Resizing({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotionConfig();
  const inner = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number | "auto">("auto");
  React.useEffect(() => {
    if (!inner.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry?.borderBoxSize[0]?.blockSize;
      if (next) setHeight(next);
    });
    observer.observe(inner.current);
    return () => observer.disconnect();
  }, []);
  return (
    // Room around it for focus rings, which would be cut off otherwise.
    <motion.div
      initial={false}
      animate={{ height }}
      transition={reduced ? { duration: 0 } : spring.smooth}
      className="-m-2 overflow-clip"
    >
      <div ref={inner} className="relative p-2">
        {children}
      </div>
    </motion.div>
  );
}

function Address({ children }: { children: React.ReactNode }) {
  return <span className="font-medium wrap-anywhere text-foreground">{children}</span>;
}

function TextButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "cursor-pointer justify-self-start rounded-sm text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

function LastUsed() {
  return (
    <span className="absolute -top-2 right-3 rounded-full border bg-surface px-2 text-[0.6875rem] leading-4 font-medium text-muted-foreground">
      Last used
    </span>
  );
}

function KeyIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9" cy="7" r="4" />
      <path d="M2 21v-1a6 6 0 0 1 9-5.2" />
      <circle cx="18" cy="13" r="3" />
      <path d="M18 16v5l1.5-1.2M18 18h1.5" />
    </svg>
  );
}

function DoneMark({ reduced }: { reduced: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      initial={reduced ? false : { scale: 0.4 }}
      animate={{ scale: 1 }}
      transition={spring.bouncy}
      className="mb-2 grid size-12 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-6"
      >
        <motion.path
          d="M20 6 9 17l-5-5"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: duration.slow, ease: ease.smooth, delay: 0.1 }}
        />
      </svg>
    </motion.span>
  );
}

export { SignInForm, type SignInFormProps, type SignInProvider, type SignInResult };
