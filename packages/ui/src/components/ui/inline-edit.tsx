"use client";

import { AnimatePresence, motion, useAnimate, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Text that turns into a field when clicked, for renaming things where they sit.
 *
 *   <InlineEdit label="Project name" value={name} onValueChange={setName} />
 *   <InlineEdit label="Bio" multiline value={bio} onValueChange={saveBio} />
 *
 * Click the text, or focus it and press Enter, to edit. Enter saves (Cmd/Ctrl+Enter when
 * multiline), Escape cancels, and clicking away saves. The field takes the text's own font
 * and size and grows with what's typed, so nothing around it jumps.
 *
 * `validate` returns a message to keep the field open with an error. `onValueChange` may
 * return a promise: the field waits while it saves, and if it rejects, shows the error's
 * message and stays open. A saved value flashes briefly so people see it took.
 */

type InlineEditProps = {
  value: string;
  onValueChange: (value: string) => void | Promise<void>;
  /** What's being edited, for the field's and the button's accessible names. */
  label: string;
  placeholder?: string;
  multiline?: boolean;
  /** Returns an error message, or nothing when the value is fine. */
  validate?: (value: string) => string | undefined | null;
  disabled?: boolean;
  /** Classes for both the text and the field, such as the font size. */
  className?: string;
};

function InlineEdit({
  value,
  onValueChange,
  label,
  placeholder = "Empty",
  multiline,
  validate,
  disabled,
  className,
}: InlineEditProps) {
  const reduced = useReducedMotionConfig();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [flash, setFlash] = React.useState(0);
  const field = React.useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const display = React.useRef<HTMLButtonElement>(null);
  const refocus = React.useRef(false);
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const errorId = React.useId();
  const hintId = React.useId();

  const start = () => {
    if (disabled) return;
    setDraft(value);
    setError(null);
    setEditing(true);
  };

  React.useLayoutEffect(() => {
    if (editing) {
      field.current?.focus();
      field.current?.select();
    } else if (refocus.current) {
      refocus.current = false;
      display.current?.focus();
    }
  }, [editing]);

  const close = (focusBack: boolean) => {
    refocus.current = focusBack;
    setEditing(false);
    setError(null);
  };

  const shake = () => {
    if (!reduced && scope.current)
      animate(scope.current, { x: [0, -6, 6, -4, 4, 0] }, { duration: 0.35 });
  };

  const save = async (focusBack: boolean) => {
    if (saving) return;
    const next = multiline ? draft : draft.trim();
    if (next === value) return close(focusBack);
    const problem = validate?.(next);
    if (problem) {
      // Clicking away from a bad value gives up on it rather than trapping focus.
      if (!focusBack) return close(false);
      setError(problem);
      shake();
      return;
    }
    try {
      const result = onValueChange(next);
      if (result instanceof Promise) {
        setSaving(true);
        await result;
      }
      setSaving(false);
      close(focusBack);
      setFlash((count) => count + 1);
    } catch (reason) {
      setSaving(false);
      setError(reason instanceof Error && reason.message ? reason.message : "Couldn't save.");
      shake();
      field.current?.focus();
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Enter" && (!multiline || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void save(true);
    }
  };

  const shared = cn(
    "rounded-md px-1.5 py-0.5 -mx-1.5 -my-0.5 font-[inherit] leading-[inherit] tracking-[inherit] text-[length:inherit]",
    multiline ? "whitespace-pre-wrap break-words" : "whitespace-pre",
  );

  return (
    <span
      ref={scope}
      data-slot="inline-edit"
      data-editing={editing || undefined}
      className={cn("relative inline-flex max-w-full flex-col align-top", className)}
    >
      {editing ? (
        <span className="inline-grid max-w-full">
          {/* An invisible copy sizes the field to its text, so it grows as people type. */}
          <span
            aria-hidden="true"
            className={cn(shared, "invisible col-start-1 row-start-1 border border-transparent")}
          >
            {`${draft || placeholder} `}
          </span>
          {React.createElement(multiline ? "textarea" : "input", {
            ref: field,
            value: draft,
            rows: multiline ? 1 : undefined,
            "aria-label": label,
            "aria-invalid": error ? true : undefined,
            "aria-describedby": error ? errorId : undefined,
            "aria-busy": saving || undefined,
            readOnly: saving,
            placeholder,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
              setDraft(event.target.value);
              if (error) setError(null);
            },
            onKeyDown,
            onBlur: () => void save(false),
            className: cn(
              shared,
              "col-start-1 row-start-1 w-full min-w-[4ch] resize-none overflow-hidden border border-ring bg-surface text-surface-foreground",
              "outline-none ring-3 ring-ring/25 placeholder:text-muted-foreground",
              error && "border-destructive ring-destructive/20",
              saving && "opacity-70",
            ),
          })}
        </span>
      ) : (
        <button
          ref={display}
          type="button"
          disabled={disabled}
          onClick={start}
          aria-describedby={hintId}
          className={cn(
            shared,
            "group relative max-w-full cursor-text border border-transparent text-left",
            "outline-none transition-colors duration-(--duration-fast) hover:bg-accent/60 focus-visible:ring-3 focus-visible:ring-ring/40",
            "disabled:cursor-default disabled:hover:bg-transparent",
            !value && "text-muted-foreground italic",
          )}
        >
          {/* A brief highlight each time a value is saved. */}
          <AnimatePresence>
            {flash > 0 && (
              <motion.span
                key={flash}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-md bg-primary/15"
                initial={{ opacity: reduced ? 0 : 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 1.2, ease: ease.smooth }}
              />
            )}
          </AnimatePresence>
          <span className="relative">{value || placeholder}</span>
        </button>
      )}
      <span id={hintId} hidden>
        Edit {label}
      </span>
      <AnimatePresence initial={false}>
        {editing && (error || saving) && (
          <motion.span
            key={error ? "error" : "saving"}
            id={error ? errorId : undefined}
            role={error ? "alert" : "status"}
            initial={{ opacity: 0, y: reduced ? 0 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration.fast }}
            className={cn(
              "absolute top-full left-0 mt-1 whitespace-nowrap text-xs font-normal not-italic tracking-normal",
              error ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {error ?? "Saving…"}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export type { InlineEditProps };
export { InlineEdit };
