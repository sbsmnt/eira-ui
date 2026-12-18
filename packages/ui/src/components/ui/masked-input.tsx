"use client";

import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * A text field that puts the spaces, slashes and brackets in for you as you type: dates, card
 * numbers, postcodes, reference codes.
 *
 *   <Field>
 *     <FieldLabel>Date of birth</FieldLabel>
 *     <MaskedInput mask="99/99/9999" guide="DD/MM/YYYY" value={date} onValueChange={setDate} />
 *   </Field>
 *   <MaskedInput mask={masks.card} autoComplete="cc-number" aria-label="Card number" />
 *
 * In a mask, 9 is a digit, a is a letter, * is either, and anything else is put in as it is. Put
 * a backslash before 9, a or * to use the character itself. Pass a function to choose the mask
 * from what's been typed.
 *
 * The value holds only what was typed ("31122026"), while the field shows it formatted
 * ("31/12/2026"), which is also what a form submits under its `name`. Pasting works with or
 * without the punctuation, and the cursor stays put when you edit in the middle. For phone
 * numbers, use Phone Input, which knows each country's format.
 */

type Mask = string | ((value: string) => string);

/** Ready-made masks. */
const masks = {
  /** Day and month in either order, then the year. */
  date: "99/99/9999",
  time: "99:99",
  /** Card numbers in groups of four, or 4-6-5 for American Express. */
  card: (value: string) => (/^3[47]/.test(value) ? "9999 999999 99999" : "9999 9999 9999 9999"),
  /** A card's expiry, month then year. */
  expiry: "99/99",
} as const;

type Token = { accepts: RegExp } | { literal: string };

const slots: Record<string, RegExp> = {
  "9": /\d/,
  a: /\p{L}/u,
  "*": /[\p{L}\p{N}]/u,
};

function tokenise(mask: string): Token[] {
  const tokens: Token[] = [];
  for (let i = 0; i < mask.length; i++) {
    const char = mask[i] as string;
    const accepts = slots[char];
    if (char === "\\" && i + 1 < mask.length) {
      i++;
      tokens.push({ literal: mask[i] as string });
    } else tokens.push(accepts ? { accepts } : { literal: char });
  }
  return tokens;
}

/** The typed characters in a text that may hold some of the mask's own, in any state of repair. */
function extract(text: string, mask: string) {
  const tokens = tokenise(mask);
  let value = "";
  let at = 0;
  for (const char of text) {
    // Step over the mask's own characters, whether or not the text has them.
    while (at < tokens.length) {
      const token = tokens[at] as Token;
      if ("accepts" in token) break;
      if (token.literal === char) break;
      at++;
    }
    const token = tokens[at];
    if (!token) {
      // Past the end. Keep it: a longer mask may have room.
      if (/[\p{L}\p{N}]/u.test(char)) value += char;
    } else if ("literal" in token) at++;
    else if (token.accepts.test(char)) {
      value += char;
      at++;
    }
  }
  return value;
}

type Formatted = {
  /** The text to show. */
  text: string;
  /** The characters that fitted the mask. */
  value: string;
  /** Whether every place is filled. */
  complete: boolean;
};

/** Puts typed characters into a mask. */
function formatMask(input: string, mask: string): Formatted {
  const chars = [...input];
  let text = "";
  let value = "";
  // The mask's own characters wait here until something typed follows them.
  let pending = "";
  for (const token of tokenise(mask)) {
    if ("literal" in token) {
      pending += token.literal;
      continue;
    }
    while (chars[0] !== undefined && !token.accepts.test(chars[0])) chars.shift();
    const char = chars.shift();
    if (char === undefined) return { text, value, complete: false };
    text += pending + char;
    value += char;
    pending = "";
  }
  return { text: text + pending, value, complete: true };
}

/** Where the cursor goes in the formatted text to have `count` typed characters before it. */
function caretAfter(count: number, mask: string, text: string, skipAhead: boolean) {
  const tokens = tokenise(mask);
  let at = 0;
  for (let seen = 0; at < tokens.length && seen < count; at++) {
    if ("accepts" in (tokens[at] as Token)) seen++;
  }
  // After typing, step past the punctuation that follows.
  while (skipAhead && at < tokens.length && "literal" in (tokens[at] as Token)) at++;
  return Math.min(at, text.length);
}

type MaskedInputProps = Omit<InputProps, "value" | "defaultValue" | "type"> & {
  mask: Mask;
  /** The typed characters, without the mask's own. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: { text: string; complete: boolean }) => void;
  /**
   * The whole shape, such as "DD/MM/YYYY". What's left of it shows faintly after the text as
   * you type. Give it one character for each of the mask's.
   */
  guide?: string;
  /** Turn letters into capitals. */
  uppercase?: boolean;
};

const guideInset = {
  sm: { plain: "px-2.5 text-sm", icon: "pl-8 text-sm" },
  md: { plain: "px-3 text-sm", icon: "pl-9 text-sm" },
  lg: { plain: "px-4 text-base", icon: "pl-11 text-base" },
} as const;

function MaskedInput({
  mask,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  guide,
  uppercase = false,
  placeholder = guide,
  size,
  startIcon,
  className,
  ref,
  onChange,
  ...props
}: MaskedInputProps) {
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current as HTMLInputElement, []);
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const maskFor = (typed: string) => (typeof mask === "function" ? mask(typed) : mask);

  const given = valueProp ?? uncontrolled;
  const current = formatMask(given, maskFor(given));

  // React puts the cursor at the end when it rewrites the text, so put it back afterwards.
  const caret = React.useRef<number | null>(null);
  const [, redraw] = React.useReducer((count: number) => count + 1, 0);
  React.useLayoutEffect(() => {
    if (caret.current === null) return;
    const at = caret.current;
    caret.current = null;
    if (document.activeElement === input.current) input.current?.setSelectionRange(at, at);
  });

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    onChange?.(event);
    const text = event.target.value;
    const cursor = event.target.selectionStart ?? text.length;
    const kind = (event.nativeEvent as InputEvent).inputType ?? "";
    const deleting = kind.startsWith("delete");
    const from = maskFor(current.value);

    let typed = extract(text, from);
    let before = extract(text.slice(0, cursor), from).length;
    if (deleting && typed === current.value && text.length < current.text.length) {
      // Only punctuation was deleted, which would come straight back. Take the character next to
      // it instead, so holding Backspace runs all the way through.
      if (kind === "deleteContentForward") typed = typed.slice(0, before) + typed.slice(before + 1);
      else if (before > 0) {
        typed = typed.slice(0, before - 1) + typed.slice(before);
        before--;
      }
    }
    if (uppercase) typed = typed.toUpperCase();

    const to = maskFor(typed);
    const next = formatMask(typed, to);
    caret.current = caretAfter(before, to, next.text, !deleting);
    redraw();
    if (next.value === current.value) return;
    if (valueProp === undefined) setUncontrolled(next.value);
    onValueChange?.(next.value, { text: next.text, complete: next.complete });
  }

  const digitsOnly = !/[a*]/.test(maskFor(current.value).replace(/\\./g, ""));
  const field = (
    <Input
      ref={input}
      inputMode={digitsOnly ? "numeric" : undefined}
      autoComplete="off"
      spellCheck={false}
      size={size}
      startIcon={startIcon}
      placeholder={placeholder}
      value={current.text}
      onChange={handleChange}
      className={cn("tabular-nums", className)}
      {...props}
    />
  );
  if (!guide) return field;

  return (
    <div data-slot="masked-input" className="relative w-full">
      {field}
      {current.text && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center overflow-hidden border border-transparent whitespace-pre text-muted-foreground tabular-nums",
            guideInset[size ?? "md"][startIcon == null ? "plain" : "icon"],
          )}
        >
          {/* The same text unseen, so the rest of the guide starts where it ends. */}
          <span className="invisible">{current.text}</span>
          {guide.slice(current.text.length)}
        </span>
      )}
    </div>
  );
}

export { formatMask, type Mask, MaskedInput, type MaskedInputProps, masks };
