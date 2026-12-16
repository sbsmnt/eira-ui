"use client";

import type * as React from "react";
import { useField } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/**
 * A label for a control that isn't inside a Field, like a checkbox or switch with its text
 * beside it. Inside a Field, use FieldLabel, which links itself up.
 *
 *   <div className="flex items-center gap-2">
 *     <Checkbox id="terms" />
 *     <Label htmlFor="terms">Accept the terms</Label>
 *   </div>
 *
 * It fades with a disabled control (a `peer` or a disabled group around it), and `required`
 * adds an asterisk that screen readers skip, since the control itself says it's required.
 */

type LabelProps = React.ComponentProps<"label"> & {
  /** Show a required marker after the text. */
  required?: boolean;
};

function Label({ className, required, htmlFor, children, ...props }: LabelProps) {
  const field = useField();
  return (
    <label
      data-slot="label"
      htmlFor={htmlFor ?? field?.controlId}
      className={cn(
        "flex w-fit items-center gap-1 text-sm leading-none font-medium select-none",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        "group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
      {(required ?? field?.required) && (
        <span aria-hidden="true" className="text-destructive">
          *
        </span>
      )}
    </label>
  );
}

export { Label, type LabelProps };
