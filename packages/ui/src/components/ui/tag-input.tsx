"use client";

import { AnimatePresence, motion, useAnimate, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A field that turns what you type into tags, for labels, recipients or keywords.
 *
 *   <Field>
 *     <FieldLabel>Topics</FieldLabel>
 *     <TagInput value={topics} onValueChange={setTopics} placeholder="Add a topic…" />
 *   </Field>
 *
 * Enter, a comma or Tab adds the text as a tag, and pasting a list adds every item at once.
 * Backspace in the empty field first highlights the last tag, then removes it. Tags pop in
 * and the rest glide aside; removed ones shrink away. Adding a tag that's already there
 * makes that tag shake instead of duplicating it. With `name`, the tags are submitted with
 * the form, one value per tag.
 */

type TagInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "size"
> & {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The most tags allowed. The field stops taking text once it's full. */
  max?: number;
  /**
   * Checks a tag before it's added. Return false to refuse it quietly, or a string to
   * replace it (to trim, lowercase or tidy it).
   */
  validate?: (tag: string) => boolean | string;
  /** Classes for the box around the tags and the text field. */
  wrapperClassName?: string;
};

function TagInput({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  max = Number.POSITIVE_INFINITY,
  validate,
  name,
  placeholder,
  className,
  wrapperClassName,
  onKeyDown,
  onPaste,
  onBlur,
  ...props
}: TagInputProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const tags = valueProp ?? uncontrolled;
  const [text, setText] = React.useState("");
  const [armed, setArmed] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeOnInvalid<HTMLDivElement>(invalid);
  const [, animate] = useAnimate();
  const reduced = useReducedMotionConfig();
  const full = tags.length >= max;
  const disabled = controlProps.disabled;

  const commit = (next: string[]) => {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };

  /**
   * Adds what it can from `items`. Returns false if any item was refused by `validate` or
   * the limit, so the field can keep that text for the user to fix.
   */
  const add = (items: string[]) => {
    const next = [...tags];
    let refused = false;
    for (const raw of items) {
      if (next.length >= max) {
        refused = true;
        break;
      }
      let tag = raw.trim();
      if (!tag) continue;
      if (validate) {
        const result = validate(tag);
        if (result === false) {
          refused = true;
          continue;
        }
        if (typeof result === "string") tag = result;
      }
      const existing = next.indexOf(tag);
      if (existing !== -1) {
        nudge(existing);
        continue;
      }
      next.push(tag);
    }
    if (next.length !== tags.length) commit(next);
    return !refused;
  };

  const nudge = (index: number) => {
    const chip = input.current
      ?.closest("[data-slot=tag-input]")
      ?.querySelectorAll<HTMLElement>("[data-slot=tag]")[index];
    if (!chip || reduced) return;
    animate(chip, { x: [0, -4, 4, -2, 0] }, { duration: 0.3, ease: "easeOut" });
  };

  const remove = (index: number) => {
    commit(tags.filter((_, i) => i !== index));
    setArmed(false);
    input.current?.focus();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a click on the box focuses the field inside, which is focusable itself
    // biome-ignore lint/a11y/useKeyWithClickEvents: as above; keyboard users reach the field directly
    <div
      ref={shake}
      data-slot="tag-input"
      data-disabled={disabled || undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) input.current?.focus();
      }}
      className={cn(
        "flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-md border border-input bg-surface px-2 py-1.5 text-sm text-surface-foreground shadow-xs",
        "transition-[border-color,box-shadow] duration-(--duration-fast) ease-(--ease-smooth) hover:border-ring/60",
        "has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/25",
        "has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:ring-destructive/20",
        "data-disabled:cursor-not-allowed data-disabled:bg-muted data-disabled:opacity-60",
        wrapperClassName,
      )}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {tags.map((tag, index) => (
          <motion.span
            key={tag}
            layout
            data-slot="tag"
            data-armed={armed && index === tags.length - 1 ? "" : undefined}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{
              opacity: 0,
              scale: 0.6,
              transition: { duration: duration.fast, ease: ease.smooth },
            }}
            transition={spring.snappy}
            className={cn(
              "inline-flex h-6 max-w-full items-center gap-1 rounded-sm bg-secondary pr-0.5 pl-2 text-xs font-medium text-secondary-foreground",
              "transition-[background-color,box-shadow] duration-(--duration-fast)",
              "data-armed:bg-destructive/15 data-armed:text-destructive data-armed:ring-1 data-armed:ring-destructive/40",
            )}
          >
            <span className="truncate">{tag}</span>
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              disabled={disabled}
              onClick={() => remove(index)}
              className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-xs text-current/60 outline-none hover:bg-foreground/10 hover:text-current focus-visible:ring-2 focus-visible:ring-ring"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                className="size-3"
              >
                <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
              </svg>
            </button>
          </motion.span>
        ))}
      </AnimatePresence>
      <input
        ref={input}
        data-slot="tag-input-field"
        value={text}
        placeholder={tags.length === 0 ? placeholder : undefined}
        readOnly={full}
        aria-description={full ? `Limit of ${max} reached` : undefined}
        onChange={(event) => {
          const next = event.target.value;
          // Typing a comma adds the tag before it.
          if (next.includes(",")) {
            const parts = next.split(",");
            const rest = parts.pop() ?? "";
            add(parts);
            setText(rest);
          } else {
            setText(next);
          }
          setArmed(false);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "Enter" || (event.key === "Tab" && text.trim())) {
            if (!text.trim()) return;
            event.preventDefault();
            if (add([text])) setText("");
          } else if (event.key === "Backspace" && text === "" && tags.length > 0) {
            event.preventDefault();
            if (armed) remove(tags.length - 1);
            else setArmed(true);
          } else if (event.key === "Escape" && armed) {
            setArmed(false);
          }
        }}
        onPaste={(event) => {
          onPaste?.(event);
          const pasted = event.clipboardData.getData("text");
          if (!/[,\n\t]/.test(pasted)) return;
          event.preventDefault();
          add(pasted.split(/[,\n\t]/));
        }}
        onBlur={(event) => {
          onBlur?.(event);
          setArmed(false);
          // Text left in the field when it loses focus becomes a tag, so it isn't lost.
          if (text.trim() && add([text])) setText("");
        }}
        className={cn(
          "h-6 min-w-20 flex-1 bg-transparent px-1 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
          className,
        )}
        {...controlProps}
      />
      {name && tags.map((tag) => <input key={tag} type="hidden" name={name} value={tag} />)}
    </div>
  );
}

export { TagInput, type TagInputProps };
