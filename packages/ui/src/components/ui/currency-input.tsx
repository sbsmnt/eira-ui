"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { useFieldControlProps } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A field for an amount of money. It groups the thousands as you type and puts the symbol
 * where the language puts it: $1,234.50 in English, 1.234,50 € in German.
 *
 *   <Field>
 *     <FieldLabel>Budget</FieldLabel>
 *     <CurrencyInput currency="EUR" value={budget} onValueChange={setBudget} />
 *   </Field>
 *
 * The value is a number, or null when it's empty. `onValueChange` also gives `minor`, the same
 * amount in whole cents (or whatever the currency's smallest unit is), which is the safer one
 * to store and add up. Either . or , types the decimal point, and a pasted "€1.234,50" or
 * "1,234.50" is understood in any language. With a `name`, a form submits the plain number.
 *
 * For a number with + and − buttons, use Number Input.
 */

type CurrencyInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "type" | "size"
> & {
  /** An ISO 4217 code, such as "EUR". */
  currency: string;
  /** The language that decides the separators and where the symbol goes. Default "en-US". */
  locale?: string;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, details: { minor: number | null; text: string }) => void;
  /** Allow amounts below zero. */
  allowNegative?: boolean;
  /** Classes for the box around the symbol and the field. */
  wrapperClassName?: string;
};

/** Past this, a number can't hold the cents exactly. */
const MAX_DIGITS = 15;

type Format = {
  decimal: string;
  group: string;
  /** Decimal places, e.g. 2 for euros and 0 for yen. */
  digits: number;
  symbol: string;
  symbolFirst: boolean;
  /** The grouped text of whole digits, e.g. "1234567" as "1,234,567". */
  integer: (digits: string) => string;
  /** An amount as it reads when it isn't being edited. */
  full: (value: number) => string;
};

function formatFor(locale: string, currency: string): Format {
  // Latin digits, so that what's shown can be typed and read back.
  const options = { numberingSystem: "latn", useGrouping: "always" } as const;
  const money = new Intl.NumberFormat(locale, { ...options, style: "currency", currency });
  const parts = money.formatToParts(1234567.8);
  const plain = new Intl.NumberFormat(locale, options).formatToParts(1234567.8);
  const find = (type: string) => plain.find((part) => part.type === type)?.value;
  const digits = money.resolvedOptions().maximumFractionDigits ?? 2;
  const whole = new Intl.NumberFormat(locale, { ...options, maximumFractionDigits: 0 });
  const full = new Intl.NumberFormat(locale, {
    ...options,
    minimumFractionDigits: digits,
    // Show what's held, even if it has more places than the currency does.
    maximumFractionDigits: Math.max(digits, 4),
  });
  return {
    decimal: find("decimal") ?? ".",
    group: find("group") ?? ",",
    digits,
    symbol: parts.find((part) => part.type === "currency")?.value ?? currency,
    symbolFirst:
      parts.findIndex((part) => part.type === "currency") <
      parts.findIndex((part) => part.type === "integer"),
    integer: (text) => whole.format(Number(text)),
    // Intl's minus can be a special character; a plain one can be typed.
    full: (value) => `${value < 0 ? "-" : ""}${full.format(Math.abs(value))}`,
  };
}

/** A pasted amount, in any language's punctuation, as plain text like "-1234.5". */
function readAmount(text: string, digits: number) {
  const negative = /[-−(]/.test(text.trim().slice(0, 3));
  const cleaned = text.replace(/[^\d.,]/g, "").replace(/^[.,]+(?=\d{3,})|[.,]+$/g, "");
  const marks = cleaned.match(/[.,]/g) ?? [];
  const last = Math.max(cleaned.lastIndexOf("."), cleaned.lastIndexOf(","));
  const after = cleaned.length - last - 1;
  const kinds = new Set(marks).size;
  // The last mark is the decimal point if it's the only one of its kind, unless it could as
  // well be separating thousands, as in "1,234".
  const isDecimal =
    last !== -1 &&
    marks.filter((mark) => mark === cleaned[last]).length === 1 &&
    (kinds === 2 || after !== 3 || digits === 3);
  const whole = (isDecimal ? cleaned.slice(0, last) : cleaned).replace(/\D/g, "");
  const fraction = isDecimal ? cleaned.slice(last + 1) : "";
  return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

/** Plain text like "-1234.5" grouped and punctuated for the language, however unfinished. */
function dress(plain: string, format: Format) {
  const negative = plain.startsWith("-") ? "-" : "";
  const [whole = "", fraction] = plain.replace("-", "").split(".");
  const kept = whole.replace(/^0+(?=\d)/, "").slice(0, MAX_DIGITS - format.digits);
  const point = fraction !== undefined && format.digits > 0;
  if (!kept && !point) return negative;
  return (
    negative +
    format.integer(kept || "0") +
    (point ? format.decimal + fraction.slice(0, format.digits) : "")
  );
}

/** Field text back to plain text: digits, with "." for the decimal point. */
function undress(text: string, format: Format, allowNegative: boolean) {
  let plain = "";
  for (const char of text) {
    if (/\d/.test(char)) plain += char;
    else if (char === format.decimal && !plain.includes(".")) plain += ".";
    else if (/[-−]/.test(char) && plain === "" && allowNegative) plain = "-";
  }
  return plain;
}

const toNumber = (plain: string) => (/\d/.test(plain) ? Number(plain) : null);

/** Not part of the number itself, so the cursor doesn't count it. */
const significant = (text: string, format: Format) =>
  [...text].filter((char) => /[\d-]/.test(char) || char === format.decimal).length;

function CurrencyInput({
  currency,
  locale = "en-US",
  value: valueProp,
  defaultValue = null,
  onValueChange,
  allowNegative = false,
  name,
  placeholder,
  className,
  wrapperClassName,
  ref,
  onChange,
  onBlur,
  onPaste,
  ...props
}: CurrencyInputProps) {
  const reduced = useReducedMotionConfig();
  const format = React.useMemo(() => formatFor(locale, currency), [locale, currency]);
  const symbolId = React.useId();
  const { disabled, readOnly } = useFieldControlProps(props);
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current as HTMLInputElement, []);

  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp === undefined ? uncontrolled : valueProp;
  // What's being typed, such as "12." on the way to "12.5", for as long as it says the same as
  // the value and in the same format.
  const [draft, setDraft] = React.useState<{ plain: string; format: Format } | null>(null);
  const text =
    draft && draft.format === format && toNumber(draft.plain) === value
      ? dress(draft.plain, format)
      : value === null
        ? ""
        : format.full(value);

  // Regrouping moves the cursor to the end, so put it back where it was.
  const caret = React.useRef<number | null>(null);
  const [, redraw] = React.useReducer((count: number) => count + 1, 0);
  React.useLayoutEffect(() => {
    if (caret.current === null) return;
    const at = caret.current;
    caret.current = null;
    if (document.activeElement === input.current) input.current?.setSelectionRange(at, at);
  });

  /** Takes new plain text, with `before` characters of the number left of the cursor. */
  function update(plain: string, before: number) {
    const next = dress(plain, format);
    const tidy = undress(next, format, allowNegative);
    let at = 0;
    for (let seen = 0; at < next.length && seen < before; at++)
      if (significant(next[at] as string, format)) seen++;
    caret.current = at;
    redraw();
    setDraft({ plain: tidy, format });
    const amount = toNumber(tidy);
    if (amount === value) return;
    if (valueProp === undefined) setUncontrolled(amount);
    onValueChange?.(amount, {
      minor: amount === null ? null : Math.round(amount * 10 ** format.digits),
      text: next,
    });
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    onChange?.(event);
    const native = event.nativeEvent as InputEvent;
    const kind = native.inputType ?? "";
    let raw = event.target.value;
    const cursor = event.target.selectionStart ?? raw.length;
    // The grouping takes care of itself, so typing either mark means the decimal point.
    if (kind === "insertText" && /^[.,]$/.test(native.data ?? ""))
      raw = raw.slice(0, cursor - 1) + format.decimal + raw.slice(cursor);

    let plain = undress(raw, format, allowNegative);
    let before = significant(raw.slice(0, cursor), format);
    // A leading zero is dropped once another digit follows it.
    if (/^-?0\d/.test(plain)) before = Math.max(0, before - 1);
    // ".5" becomes "0.5".
    if (/^-?\./.test(plain)) before++;
    if (plain === undress(text, format, allowNegative) && kind.startsWith("delete")) {
      // Only a grouping mark was deleted: take the digit next to it instead.
      if (kind === "deleteContentForward") plain = plain.slice(0, before) + plain.slice(before + 1);
      else if (before > 0) {
        plain = plain.slice(0, before - 1) + plain.slice(before);
        before--;
      }
    }
    update(plain, before);
  }

  const symbol = (
    <InputGroupAddon align={format.symbolFirst ? "inline-start" : "inline-end"}>
      <span id={symbolId} className="relative inline-grid overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={format.symbol}
            initial={reduced ? { opacity: 0 } : { y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { y: -14, opacity: 0 }}
            transition={spring.snappy}
            className="font-normal"
          >
            {format.symbol}
          </motion.span>
        </AnimatePresence>
      </span>
    </InputGroupAddon>
  );

  return (
    <InputGroup data-currency={currency} className={wrapperClassName}>
      {symbol}
      <InputGroupInput
        ref={input}
        type="text"
        inputMode={format.digits > 0 ? "decimal" : "numeric"}
        autoComplete="off"
        placeholder={placeholder ?? format.full(0)}
        {...props}
        // Reads the symbol out along with the label.
        aria-describedby={[symbolId, props["aria-describedby"]].filter(Boolean).join(" ")}
        value={text}
        onChange={handleChange}
        onPaste={(event) => {
          onPaste?.(event);
          if (event.defaultPrevented || disabled || readOnly) return;
          const pasted = event.clipboardData.getData("text");
          const field = event.currentTarget;
          const start = field.selectionStart ?? 0;
          const end = field.selectionEnd ?? start;
          // Pasting over everything. A few digits pasted into the middle go in as if typed.
          if (!/\d/.test(pasted) || start > 0 || end < field.value.length) return;
          event.preventDefault();
          const amount = readAmount(pasted, format.digits);
          update(allowNegative ? amount : amount.replace("-", ""), Number.POSITIVE_INFINITY);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          // Settles "12.5" into "12.50".
          setDraft(null);
        }}
        className={cn("tabular-nums", format.symbolFirst ? "pl-2" : "pr-2 text-right", className)}
      />
      {name && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}
    </InputGroup>
  );
}

export { CurrencyInput, type CurrencyInputProps };
