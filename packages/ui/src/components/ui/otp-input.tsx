"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A one-time code, typed one character per box.
 *
 *   <Field>
 *     <FieldLabel>Verification code</FieldLabel>
 *     <OTPInput length={6} groups={[3, 3]} onComplete={verify} />
 *   </Field>
 *
 * It is one real input under the boxes, so pasting a whole code, SMS autofill and password
 * managers all work. Each character pops into its box, a ring slides to the next box to
 * fill, and the boxes shake when the Field marks the code invalid.
 */

const patterns = {
  digits: /^\d+$/,
  alphanumeric: /^[a-zA-Z0-9]+$/,
} as const;

type OTPInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "maxLength" | "pattern" | "size" | "type"
> & {
  /** How many characters the code has. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Runs once every box is filled, with the whole code. */
  onComplete?: (value: string) => void;
  /** Which characters are allowed. Letters are kept as typed. */
  pattern?: keyof typeof patterns | RegExp;
  /** Split the boxes into groups with a dash between, e.g. [3, 3]. Defaults to one group. */
  groups?: number[];
  /** Hide the characters, like a PIN. */
  mask?: boolean;
  size?: "sm" | "md" | "lg";
  /** Classes for the outer wrapper. */
  wrapperClassName?: string;
};

const slotSizes = {
  sm: "h-9 w-8 text-base",
  md: "h-11 w-10 text-lg",
  lg: "h-14 w-12 text-2xl rounded-lg",
} as const;

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }
  };
}

function OTPInput({
  length = 6,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onComplete,
  pattern = "digits",
  groups,
  mask = false,
  size = "md",
  className,
  wrapperClassName,
  ref,
  onFocus,
  onBlur,
  onSelect,
  ...props
}: OTPInputProps) {
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeOnInvalid<HTMLDivElement>(invalid);
  const input = React.useRef<HTMLInputElement>(null);
  const ringGroup = React.useId();

  const [uncontrolled, setUncontrolled] = React.useState(defaultValue.slice(0, length));
  const value = (valueProp ?? uncontrolled).slice(0, length);
  const [focused, setFocused] = React.useState(false);
  const allowed = typeof pattern === "string" ? patterns[pattern] : pattern;

  function change(raw: string) {
    // Keep only allowed characters, so a pasted "123-456" becomes "123456".
    const next = Array.from(raw)
      .filter((char) => allowed.test(char))
      .join("")
      .slice(0, length);
    if (next === value) return;
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
    if (next.length === length) onComplete?.(next);
  }

  // The caret always sits after the last character: boxes are filled and cleared in order.
  const keepCaretAtEnd = () => {
    const node = input.current;
    if (node && document.activeElement === node) node.setSelectionRange(value.length, value.length);
  };

  const sizes = groups?.length ? groups : [length];
  let start = 0;
  const slotGroups = sizes.map((count) => {
    const indexes = Array.from({ length: count }, (_, offset) => start + offset);
    start += count;
    return indexes;
  });
  const activeIndex = focused ? Math.min(value.length, length - 1) : -1;
  const isDigits = pattern === "digits";

  return (
    <div
      ref={shake}
      data-slot="otp-input"
      className={cn(
        "relative inline-flex items-center gap-2 has-disabled:cursor-not-allowed has-disabled:opacity-60",
        wrapperClassName,
      )}
    >
      <LayoutGroup id={ringGroup}>
        {slotGroups.map((indexes, groupIndex) => (
          <React.Fragment key={indexes[0]}>
            {groupIndex > 0 && (
              <span aria-hidden="true" className="h-0.5 w-2.5 rounded-full bg-border" />
            )}
            <div className="flex items-center gap-1.5">
              {indexes.map((index) => {
                const char = value[index];
                const active = index === activeIndex;
                return (
                  <div
                    key={index}
                    aria-hidden="true"
                    data-slot="otp-slot"
                    data-active={active || undefined}
                    data-filled={char ? true : undefined}
                    className={cn(
                      "relative flex items-center justify-center rounded-md border border-input bg-surface font-medium text-surface-foreground tabular-nums shadow-xs",
                      "transition-[border-color,background-color] duration-(--duration-fast) ease-(--ease-smooth)",
                      invalid && "border-destructive",
                      slotSizes[size],
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="otp-ring"
                        transition={spring.snappy}
                        className={cn(
                          "pointer-events-none absolute -inset-px rounded-[inherit] border border-ring ring-3 ring-ring/25",
                          invalid && "border-destructive ring-destructive/20",
                        )}
                      />
                    )}
                    <AnimatePresence initial={false} mode="popLayout">
                      {char ? (
                        <motion.span
                          key={`${index}-${char}`}
                          initial={{ opacity: 0, scale: 0.5, y: 6 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.1 } }}
                          transition={spring.bouncy}
                        >
                          {mask ? "•" : char}
                        </motion.span>
                      ) : (
                        active && (
                          <motion.span
                            key="caret"
                            className="h-[45%] w-px bg-foreground"
                            animate={{ opacity: [1, 1, 0, 0] }}
                            transition={{
                              duration: 1,
                              times: [0, 0.5, 0.5, 1],
                              repeat: Number.POSITIVE_INFINITY,
                            }}
                          />
                        )
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </React.Fragment>
        ))}
      </LayoutGroup>
      <input
        ref={mergeRefs(ref, input)}
        data-slot="otp-input-control"
        type={mask ? "password" : "text"}
        inputMode={isDigits ? "numeric" : "text"}
        autoComplete="one-time-code"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={length}
        pattern={isDigits ? `\\d{${length}}` : undefined}
        value={value}
        onChange={(event) => change(event.target.value)}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
          requestAnimationFrame(keepCaretAtEnd);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        onSelect={(event) => {
          onSelect?.(event);
          keepCaretAtEnd();
        }}
        className={cn(
          // Invisible but on top, so taps and clicks anywhere on the boxes focus it.
          "absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none disabled:cursor-not-allowed",
          "selection:bg-transparent",
          className,
        )}
        {...controlProps}
      />
    </div>
  );
}

export { OTPInput, type OTPInputProps };
