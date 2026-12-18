"use client";

import examples from "libphonenumber-js/examples.mobile.json";
import {
  AsYouType,
  type CountryCode,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
} from "libphonenumber-js/min";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useFieldControlProps } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A phone number field with a country picker. It formats the number the way that country
 * writes it as you type, and gives you one standard form to store.
 *
 *   const [phone, setPhone] = useState("");
 *   <Field invalid={touched && !isValidPhoneNumber(phone)}>
 *     <FieldLabel>Mobile</FieldLabel>
 *     <PhoneInput defaultCountry="PT" value={phone} onValueChange={setPhone} />
 *     <FieldError>Check the number and country.</FieldError>
 *   </Field>
 *
 * The value is in E.164, the international standard: "+351912345678". Typing or pasting a
 * number that starts with + picks its country. With a `name`, a form submits the same value.
 * Formats and rules come from libphonenumber-js. It can tell that a number is well formed for
 * its country, not that anyone answers it.
 *
 * Flags are emoji, which Windows shows as the country's two letters.
 */

type PhoneDetails = {
  country: CountryCode;
  /** Whether it's a complete, well-formed number for its country. */
  valid: boolean;
  /** The number as shown in the field. */
  text: string;
};

type PhoneInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "type" | "size"
> & {
  /** The number in E.164, such as "+351912345678", or "" for none. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: PhoneDetails) => void;
  /** The country to start on, when the value doesn't say. Default "US". */
  defaultCountry?: CountryCode;
  /** Offer only these countries. */
  countries?: CountryCode[];
  /** Countries to list first. */
  suggested?: CountryCode[];
  /** The language of the country names. Default "en". */
  locale?: string;
  /** Text for the country picker, to translate it. */
  labels?: Partial<typeof defaultLabels>;
  /** Classes for the box around the picker and the field. */
  wrapperClassName?: string;
};

const defaultLabels = {
  country: "Country",
  search: "Search countries…",
  empty: "No country matches.",
  suggested: "Suggested",
  all: "All countries",
};

/** The digits, and a + if it comes first. */
const strip = (text: string) => text.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");

const flagOf = (country: string) =>
  String.fromCodePoint(...[...country].map((letter) => 0x1f1a5 + letter.charCodeAt(0)));

function formatTyped(text: string, country: CountryCode) {
  const formatter = new AsYouType(text.startsWith("+") ? undefined : country);
  return { text: formatter.input(text), country: formatter.getCountry() };
}

/** What's typed as E.164. Half-typed numbers come out as their digits so far. */
function toValue(text: string, country: CountryCode) {
  const digits = strip(text);
  if (digits === "" || digits === "+") return { value: "", valid: false };
  const parsed = parsePhoneNumberFromString(text, country);
  if (parsed) return { value: parsed.number as string, valid: parsed.isValid() };
  return {
    value: digits.startsWith("+") ? digits : `+${getCountryCallingCode(country)}${digits}`,
    valid: false,
  };
}

/** A stored value as its country and the text to show. */
function fromValue(value: string, fallback: CountryCode) {
  const parsed = value ? parsePhoneNumberFromString(value, fallback) : undefined;
  if (!parsed) return { value, country: fallback, text: formatTyped(strip(value), fallback).text };
  // Countries can share a calling code, so stay on the current one unless the number says more.
  const country =
    parsed.country ??
    (getCountryCallingCode(fallback) === parsed.countryCallingCode
      ? fallback
      : getCountries().find((code) => getCountryCallingCode(code) === parsed.countryCallingCode));
  return { value, country: country ?? fallback, text: parsed.formatNational() };
}

function PhoneInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  defaultCountry = "US",
  countries,
  suggested = [],
  locale = "en",
  labels: labelsProp,
  wrapperClassName,
  className,
  placeholder,
  name,
  ref,
  onChange,
  onBlur,
  ...props
}: PhoneInputProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const reduced = useReducedMotionConfig();
  const { disabled, readOnly } = useFieldControlProps(props);
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current as HTMLInputElement, []);
  const [open, setOpen] = React.useState(false);

  const [stored, setStored] = React.useState(() =>
    fromValue(valueProp ?? defaultValue, defaultCountry),
  );
  // Follow the value when it's changed from outside.
  let state = stored;
  if (valueProp !== undefined && valueProp !== stored.value) {
    state = fromValue(valueProp, stored.country);
    setStored(state);
  }
  const { country, text } = state;

  const names = React.useMemo(() => new Intl.DisplayNames(locale, { type: "region" }), [locale]);
  const nameOf = (code: CountryCode) => names.of(code) ?? code;

  // Formatting moves the cursor to the end, so put it back where it was.
  const caret = React.useRef<number | null>(null);
  const [, redraw] = React.useReducer((count: number) => count + 1, 0);
  React.useLayoutEffect(() => {
    if (caret.current === null) return;
    const at = caret.current;
    caret.current = null;
    if (document.activeElement === input.current) input.current?.setSelectionRange(at, at);
  });

  function update(nextText: string, nextCountry: CountryCode) {
    const { value, valid } = toValue(nextText, nextCountry);
    setStored({ value, country: nextCountry, text: nextText });
    if (value !== state.value || nextCountry !== country)
      onValueChange?.(value, { country: nextCountry, valid, text: nextText });
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    onChange?.(event);
    const raw = event.target.value;
    const cursor = event.target.selectionStart ?? raw.length;
    const kind = (event.nativeEvent as InputEvent).inputType ?? "";
    let digits = strip(raw);
    let before = strip(raw.slice(0, cursor)).length;
    if (digits === strip(text) && raw.length < text.length && kind.startsWith("delete")) {
      // Only a space or bracket was deleted: take the digit next to it instead.
      if (kind === "deleteContentForward")
        digits = digits.slice(0, before) + digits.slice(before + 1);
      else if (before > 0) {
        digits = digits.slice(0, before - 1) + digits.slice(before);
        before--;
      }
    }
    const next = formatTyped(digits, country);
    const allowed = next.country && (!countries || countries.includes(next.country));
    const detected = digits.startsWith("+") && allowed ? next.country : undefined;

    let at = 0;
    for (let seen = 0; at < next.text.length && seen < before; at++)
      if (/[\d+]/.test(next.text[at] as string)) seen++;
    // At the end of the digits, stay past a closing bracket too.
    caret.current = before === digits.length && !kind.startsWith("delete") ? next.text.length : at;
    redraw();
    update(next.text, detected ?? country);
  }

  function chooseCountry(next: CountryCode) {
    setOpen(false);
    // A number typed with its calling code keeps only the rest of it.
    const national = text.startsWith("+")
      ? (parsePhoneNumberFromString(text)?.nationalNumber ?? "")
      : strip(text);
    update(formatTyped(national, next).text, next);
  }

  const available = React.useMemo(() => {
    const collator = new Intl.Collator(locale);
    return [...(countries ?? getCountries())].sort((a, b) =>
      collator.compare(names.of(a) ?? a, names.of(b) ?? b),
    );
  }, [countries, locale, names]);
  const first = suggested.filter((code) => available.includes(code));
  const rest = available.filter((code) => !first.includes(code));
  const example = placeholder ?? getExampleNumber(country, examples)?.formatNational();

  const item = (code: CountryCode) => (
    <CommandItem
      key={code}
      value={nameOf(code)}
      keywords={[code, `+${getCountryCallingCode(code)}`]}
      onSelect={() => chooseCountry(code)}
    >
      <span aria-hidden="true" className="text-base leading-none">
        {flagOf(code)}
      </span>
      <span className={cn("min-w-0 flex-1 truncate", code === country && "font-semibold")}>
        {nameOf(code)}
        {code === country && <span className="sr-only"> (current)</span>}
      </span>
      <span className="text-muted-foreground tabular-nums">+{getCountryCallingCode(code)}</span>
    </CommandItem>
  );

  return (
    <InputGroup className={wrapperClassName}>
      <InputGroupAddon>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <InputGroupButton
              size="sm"
              disabled={disabled || readOnly}
              aria-label={`${labels.country}: ${nameOf(country)}, +${getCountryCallingCode(country)}`}
              // Node and the browser can know a country by slightly different names.
              suppressHydrationWarning
              className="h-7 gap-1.5 px-1.5 text-foreground"
            >
              <span className="relative inline-grid h-5 w-5 place-items-center overflow-hidden text-base leading-none">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    key={country}
                    initial={reduced ? { opacity: 0 } : { y: 18, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reduced ? { opacity: 0 } : { y: -18, opacity: 0 }}
                    transition={spring.snappy}
                  >
                    {flagOf(country)}
                  </motion.span>
                </AnimatePresence>
              </span>
              {!text.startsWith("+") && (
                <span className="font-normal text-muted-foreground tabular-nums">
                  +{getCountryCallingCode(country)}
                </span>
              )}
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                data-icon-motion="none"
                className={cn(
                  "text-muted-foreground [transition:rotate_var(--duration-slow)_var(--ease-spring)]",
                  open && "rotate-180",
                )}
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </InputGroupButton>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            aria-label={labels.country}
            className="w-72 max-w-[calc(100vw-1rem)] p-0"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              input.current?.focus();
            }}
          >
            <Command>
              <CommandInput placeholder={labels.search} aria-label={labels.search} />
              <CommandList className="max-h-64">
                <CommandEmpty>{labels.empty}</CommandEmpty>
                {first.length > 0 && (
                  <CommandGroup heading={labels.suggested}>{first.map(item)}</CommandGroup>
                )}
                <CommandGroup heading={first.length > 0 ? labels.all : undefined}>
                  {rest.map(item)}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </InputGroupAddon>
      <InputGroupInput
        ref={input}
        type="tel"
        autoComplete="tel"
        placeholder={example}
        value={text}
        onChange={handleChange}
        onBlur={(event) => {
          onBlur?.(event);
          // A finished number typed with its calling code settles into the country's own format.
          if (text.startsWith("+") && toValue(text, country).valid)
            setStored(fromValue(state.value, country));
        }}
        className={cn("pl-2 tabular-nums", className)}
        {...props}
      />
      {name && <input type="hidden" name={name} value={state.value} disabled={disabled} />}
    </InputGroup>
  );
}

export {
  type CountryCode,
  isValidPhoneNumber,
  type PhoneDetails,
  PhoneInput,
  type PhoneInputProps,
};
