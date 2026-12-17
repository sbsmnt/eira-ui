"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import type * as React from "react";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root>;

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }
  };
}

// Each mark has a path length of 1, so a dash offset of 1 hides it and 0 draws it in full.
const mark =
  "[stroke-dasharray:1] [stroke-dashoffset:1] [transition:stroke-dashoffset_var(--duration-base)_var(--ease-smooth)]";

/**
 * A checkbox whose tick draws itself in and whose box springs on press.
 *
 *   <Checkbox id="terms" checked={agreed} onCheckedChange={(value) => setAgreed(value === true)} />
 *   <Label htmlFor="terms">I agree to the terms</Label>
 *   <Checkbox checked="indeterminate" aria-label="Select all" />
 *
 * Supports the indeterminate state (`checked="indeterminate"`) and joins a Field
 * automatically.
 */
function Checkbox({ className, ref, ...props }: CheckboxProps) {
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeOnInvalid<HTMLButtonElement>(invalid);

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      ref={mergeRefs(ref, shake)}
      className={cn(
        "group/checkbox peer relative grid size-4.5 shrink-0 cursor-pointer place-items-center rounded-[5px] border border-input bg-surface text-primary-foreground shadow-xs",
        "[transition:transform_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-fast)_var(--ease-smooth),border-color_var(--duration-fast)_var(--ease-smooth),box-shadow_var(--duration-fast)_var(--ease-smooth)]",
        "hover:border-ring/60 active:scale-[0.85] active:[transition-duration:var(--duration-instant)]",
        "data-[state=checked]:border-primary data-[state=checked]:bg-primary",
        "data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary",
        "outline-none focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:border-ring",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/20",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
        className,
      )}
      {...controlProps}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-3.5"
      >
        <path
          d="M3.5 8.5 6.5 11.5 12.5 4.5"
          pathLength={1}
          className={cn(mark, "group-data-[state=checked]/checkbox:[stroke-dashoffset:0]")}
        />
        <path
          d="M4 8h8"
          pathLength={1}
          className={cn(mark, "group-data-[state=indeterminate]/checkbox:[stroke-dashoffset:0]")}
        />
      </svg>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox, type CheckboxProps };
