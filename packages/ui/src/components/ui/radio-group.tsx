"use client";

import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import type * as React from "react";
import { useField, useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/**
 * A set of options where only one can be chosen. Arrow keys move between them.
 *
 *   <Field>
 *     <FieldLabel>Plan</FieldLabel>
 *     <RadioGroup defaultValue="pro">
 *       <label className="flex items-center gap-2"><RadioGroupItem value="free" /> Free</label>
 *       <label className="flex items-center gap-2"><RadioGroupItem value="pro" /> Pro</label>
 *     </RadioGroup>
 *   </Field>
 *
 * Inside a Field the group is labelled by the FieldLabel.
 */

type RadioGroupProps = React.ComponentProps<typeof RadioGroupPrimitive.Root>;

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }
  };
}

function RadioGroup({ className, ref, ...props }: RadioGroupProps) {
  const field = useField();
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeOnInvalid<HTMLDivElement>(invalid);
  const labelled = props["aria-label"] != null || props["aria-labelledby"] != null;

  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      ref={mergeRefs(ref, shake)}
      aria-labelledby={!labelled && field ? field.labelId : undefined}
      className={cn("group/radios grid gap-2.5", className)}
      {...controlProps}
    />
  );
}

type RadioGroupItemProps = React.ComponentProps<typeof RadioGroupPrimitive.Item>;

/** One option. The dot springs in when it's chosen. */
function RadioGroupItem({ className, ...props }: RadioGroupItemProps) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        "group/radio relative grid size-4.5 shrink-0 cursor-pointer place-items-center rounded-full border border-input bg-surface shadow-xs",
        "[transition:transform_var(--duration-slow)_var(--ease-spring),border-color_var(--duration-fast)_var(--ease-smooth),box-shadow_var(--duration-fast)_var(--ease-smooth)]",
        "hover:border-ring/60 active:scale-[0.85] active:[transition-duration:var(--duration-instant)]",
        "data-[state=checked]:border-primary",
        "outline-none focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:border-ring",
        "group-aria-invalid/radios:border-destructive",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        forceMount
        className={cn(
          "size-2 rounded-full bg-primary",
          "[transition:transform_var(--duration-slow)_var(--ease-spring),opacity_var(--duration-fast)_var(--ease-smooth)]",
          "data-[state=unchecked]:scale-0 data-[state=unchecked]:opacity-0",
        )}
      />
    </RadioGroupPrimitive.Item>
  );
}

export { RadioGroup, RadioGroupItem, type RadioGroupItemProps, type RadioGroupProps };
