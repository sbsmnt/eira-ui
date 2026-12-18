"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Asks one question, then why, then says thank you.
 *
 *   <FeedbackWidget
 *     question="Was this page helpful?"
 *     onScore={(score) => track("helpful", score)}
 *     onSubmit={({ score, comment }) => sendFeedback(score, comment)}
 *   />
 *
 * `variant` picks the answers: "thumbs" scores 1 for up and 0 for down, "faces" 1 to 5, and
 * "nps" 0 to 10, for "how likely are you to recommend us?".
 *
 * Most people answer and leave, so `onScore` is called as soon as they pick, and again if they
 * change their mind. `onSubmit` is called with the comment when they send it. Return a promise
 * from it, and the button waits; if it fails, what they wrote stays and they can try again.
 * Without `onSubmit` there's no comment box, and it says thank you straight away.
 */

type FeedbackVariant = "thumbs" | "faces" | "nps";
type Feedback = { score: number; comment: string };

const THUMB =
  "M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z";

function ThumbIcon({ down }: { down: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-5", down && "rotate-180")}
    >
      <path d={THUMB} />
    </svg>
  );
}

/** From a frown at 1 to a wide smile at 5. */
function FaceIcon({ score }: { score: number }) {
  const bend = (score - 3) * 2.2;
  const ends = 15 - bend / 4;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-7"
    >
      <circle cx={12} cy={12} r={10} />
      <path d="M9 9.2v.6M15 9.2v.6" strokeWidth={2.25} />
      <path d={`M8 ${ends}Q12 ${ends + bend} 16 ${ends}`} />
    </svg>
  );
}

const answers: Record<FeedbackVariant, { score: number; label: string }[]> = {
  thumbs: [
    { score: 1, label: "Yes" },
    { score: 0, label: "No" },
  ],
  faces: ["Very bad", "Bad", "Okay", "Good", "Very good"].map((label, index) => ({
    score: index + 1,
    label,
  })),
  nps: Array.from({ length: 11 }, (_, score) => ({ score, label: String(score) })),
};

const questions: Record<FeedbackVariant, string> = {
  thumbs: "Was this helpful?",
  faces: "How was it?",
  nps: "How likely are you to recommend us?",
};

const top: Record<FeedbackVariant, number> = { thumbs: 1, faces: 5, nps: 10 };

type AnswerProps = {
  variant: FeedbackVariant;
  score: number;
  label: string;
  name: string;
  picked: number | null;
  onPick: (score: number) => void;
};

function Answer({ variant, score, label, name, picked, onPick }: AnswerProps) {
  const reduced = useReducedMotionConfig();
  const chosen = picked === score;
  const filled = variant === "nps" && picked !== null && score <= picked;
  return (
    <label
      title={variant === "faces" ? label : undefined}
      // The colour runs along the numbers up to the one picked.
      style={filled ? { transitionDelay: `${score * 18}ms` } : undefined}
      className={cn(
        "relative flex cursor-pointer items-center justify-center select-none",
        "[transition:scale_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-base),color_var(--duration-base),border-color_var(--duration-base)]",
        "has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-surface",
        "active:scale-92 motion-reduce:active:scale-100 has-disabled:pointer-events-none",
        variant === "thumbs" && [
          "gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium hover:bg-accent",
          chosen && "border-primary bg-primary/10 text-primary hover:bg-primary/10",
        ],
        variant === "faces" && [
          "size-11 rounded-full text-muted-foreground hover:scale-110 hover:text-foreground motion-reduce:hover:scale-100",
          chosen && "scale-115 text-primary hover:scale-115 hover:text-primary",
          picked !== null && !chosen && "opacity-50",
        ],
        variant === "nps" && [
          "h-9 rounded-md border text-sm tabular-nums hover:border-primary",
          filled && "border-primary bg-primary text-primary-foreground",
        ],
      )}
    >
      <input
        type="radio"
        name={name}
        value={score}
        checked={chosen}
        onChange={() => onPick(score)}
        className="sr-only"
      />
      {variant === "nps" ? (
        label
      ) : (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={
            chosen && !reduced
              ? variant === "thumbs"
                ? { rotate: [0, score ? -22 : 22, 0], y: [0, score ? -4 : 4, 0] }
                : { rotate: [0, -10, 8, 0], y: [0, -3, 0, 0] }
              : { rotate: 0, y: 0 }
          }
          transition={{ duration: 0.45, ease: ease.smooth }}
          className="flex"
        >
          {variant === "thumbs" ? <ThumbIcon down={score === 0} /> : <FaceIcon score={score} />}
        </motion.span>
      )}
      {variant === "thumbs" && label}
      {variant === "faces" && <span className="sr-only">{label}</span>}
    </label>
  );
}

type FeedbackWidgetProps = Omit<
  React.ComponentProps<"form">,
  "onSubmit" | "children" | "defaultValue" | "ref"
> & {
  variant?: FeedbackVariant;
  question?: string;
  /** What to ask next, which can depend on the score. */
  followUp?: string | ((score: number) => string);
  placeholder?: string;
  /** Called as soon as someone picks, and again if they change their mind. */
  onScore?: (score: number) => void;
  /** Called with the comment, which may be empty. Without it, there's no comment box. */
  onSubmit?: (feedback: Feedback) => unknown;
  /** Shown at the end. */
  thanks?: React.ReactNode;
  /** What the two ends of "nps" mean. */
  ends?: [low: string, high: string];
};

function FeedbackWidget({
  variant = "thumbs",
  question = questions[variant],
  followUp = (score) => (score >= top[variant] * 0.7 ? "What did you like?" : "What went wrong?"),
  placeholder = "Optional",
  onScore,
  onSubmit,
  thanks = "Thank you for your feedback.",
  ends = ["Not likely", "Very likely"],
  className,
  ...props
}: FeedbackWidgetProps) {
  const reduced = useReducedMotionConfig();
  const id = React.useId();
  const [score, setScore] = React.useState<number | null>(null);
  const [comment, setComment] = React.useState("");
  const [status, setStatus] = React.useState<"asking" | "sending" | "failed" | "done">("asking");
  const sending = status === "sending";
  const form = React.useRef<HTMLFormElement>(null);

  // The answers are about to go, so the focus moves to the form rather than getting lost.
  React.useEffect(() => {
    if (status === "done" && form.current?.contains(document.activeElement)) form.current.focus();
  }, [status]);

  const pick = (next: number) => {
    setScore(next);
    onScore?.(next);
    if (!onSubmit) setStatus("done");
  };
  const send = async () => {
    if (score === null || sending) return;
    setStatus("sending");
    try {
      await onSubmit?.({ score, comment: comment.trim() });
      setStatus("done");
    } catch {
      setStatus("failed");
    }
  };

  const fold = {
    initial: { height: 0, opacity: 0 },
    animate: { height: "auto", opacity: 1 },
    exit: { height: 0, opacity: 0 },
    transition: { duration: duration.slow, ease: ease.smooth },
  };

  return (
    <form
      ref={form}
      aria-label={question}
      tabIndex={-1}
      data-slot="feedback-widget"
      data-variant={variant}
      data-status={status}
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
      className={cn(
        "w-full max-w-md rounded-xl border bg-surface p-4 text-surface-foreground outline-none",
        className,
      )}
      {...props}
    >
      <AnimatePresence initial={false}>
        {status !== "done" && (
          // The sides leave room for the focus rings, which the folding would cut off.
          <motion.div key="ask" {...fold} className="-m-1.5 overflow-hidden">
            <div className="p-1.5">
              <fieldset
                disabled={sending}
                className={cn(
                  "min-w-0",
                  variant === "thumbs" && "flex flex-wrap items-center justify-between gap-3",
                )}
              >
                {/* A legend can't sit on the same line as the answers, so it points here. */}
                <legend className="sr-only">{question}</legend>
                <p aria-hidden="true" className="text-sm font-medium">
                  {question}
                </p>
                <div
                  className={cn(
                    variant === "thumbs" && "flex gap-2",
                    variant === "faces" && "mt-2 -ml-2 flex gap-1",
                    variant === "nps" && "mt-3 grid grid-cols-11 gap-1",
                  )}
                >
                  {answers[variant].map((answer) => (
                    <Answer
                      key={answer.score}
                      {...answer}
                      variant={variant}
                      name={`${id}-score`}
                      picked={score}
                      onPick={pick}
                    />
                  ))}
                </div>
                {variant === "nps" && (
                  <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                    <span>{ends[0]}</span>
                    <span>{ends[1]}</span>
                  </div>
                )}
              </fieldset>
              <AnimatePresence initial={false}>
                {score !== null && onSubmit && (
                  <motion.div key="why" {...fold} className="-mx-1.5 overflow-hidden px-1.5">
                    <div className="grid gap-2 pt-4 pb-1.5">
                      <label htmlFor={`${id}-comment`} className="text-sm font-medium">
                        {typeof followUp === "function" ? followUp(score) : followUp}
                      </label>
                      <Textarea
                        id={`${id}-comment`}
                        rows={3}
                        value={comment}
                        placeholder={placeholder}
                        disabled={sending}
                        onChange={(event) => setComment(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                            event.preventDefault();
                            void send();
                          }
                        }}
                      />
                      <div className="flex items-center justify-end gap-3">
                        {status === "failed" && (
                          <p role="alert" className="mr-auto text-sm text-destructive">
                            That didn't send. Try again.
                          </p>
                        )}
                        <Button type="submit" size="sm" loading={sending}>
                          Send
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Always there, so screen readers notice when it fills. */}
      <div role="status">
        {status === "done" && (
          <motion.div
            initial={{ opacity: 0, y: reduced ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...spring.smooth, delay: duration.base }}
            className="flex items-center gap-2.5 text-sm font-medium"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5 shrink-0 text-primary"
            >
              {["M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20", "m8.5 12.5 2.5 2.5 5-5.5"].map(
                (d, index) => (
                  <motion.path
                    key={d}
                    d={d}
                    initial={{ pathLength: reduced ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{
                      duration: duration.slow,
                      delay: duration.base + index * 0.2,
                      ease: ease.smooth,
                    }}
                  />
                ),
              )}
            </svg>
            <span>{thanks}</span>
          </motion.div>
        )}
      </div>
    </form>
  );
}

export { type Feedback, type FeedbackVariant, FeedbackWidget, type FeedbackWidgetProps };
