"use client";

import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/**
 * A text field with things attached: a prefix like "https://", a unit, an icon, buttons, or
 * a toolbar above or below a textarea.
 *
 *   <InputGroup>
 *     <InputGroupAddon><InputGroupText>https://</InputGroupText></InputGroupAddon>
 *     <InputGroupInput placeholder="example.com" />
 *     <InputGroupAddon align="inline-end">
 *       <InputGroupButton aria-label="Copy"><Copy /></InputGroupButton>
 *     </InputGroupAddon>
 *   </InputGroup>
 *
 * The whole group looks and behaves like one input: it takes the focus ring, turns red and
 * shakes once when the field inside becomes invalid (it joins a Field like Input does), and
 * clicking an addon focuses the field. Addon icons light up while the field has focus.
 */

function InputGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and legend
    <div
      role="group"
      data-slot="input-group"
      className={cn(
        "group/input-group relative flex w-full min-w-0 items-center rounded-md border border-input bg-surface text-surface-foreground shadow-xs",
        "transition-[border-color,box-shadow,background-color] duration-(--duration-fast) ease-(--ease-smooth)",
        "hover:border-ring/60",
        "has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-3 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/25",
        "has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:hover:border-destructive has-[[data-slot][aria-invalid=true]]:ring-destructive/20",
        "has-[[data-slot=input-group-control]:disabled]:cursor-not-allowed has-[[data-slot=input-group-control]:disabled]:bg-muted has-[[data-slot=input-group-control]:disabled]:opacity-60",
        // A textarea with a toolbar stacks the addons above or below it.
        "h-10 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>textarea]:h-auto",
        className,
      )}
      {...props}
    />
  );
}

const addonVariants = cva(
  [
    "flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-sm font-medium text-muted-foreground select-none",
    "[&>svg:not([class*='size-'])]:size-4 [&>svg]:transition-colors [&>svg]:duration-(--duration-fast)",
    "group-has-[[data-slot=input-group-control]:focus-visible]/input-group:[&>svg]:text-foreground",
    "group-has-[[aria-invalid=true]]/input-group:[&>svg]:text-destructive",
  ],
  {
    variants: {
      align: {
        "inline-start": "order-first pl-3 has-[>button]:pl-1.5 has-[>kbd]:pl-2",
        "inline-end": "order-last pr-3 has-[>button]:pr-1.5 has-[>kbd]:pr-2",
        "block-start":
          "order-first w-full justify-start border-b px-3 pt-2.5 pb-2 group-has-[>input]/input-group:pt-2.5",
        "block-end": "order-last w-full justify-start border-t px-3 pt-2 pb-2.5",
      },
    },
    defaultVariants: { align: "inline-start" },
  },
);

function InputGroupAddon({
  className,
  align = "inline-start",
  onMouseDown,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof addonVariants>) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a pointer convenience; the field itself is focusable
    <div
      data-slot="input-group-addon"
      data-align={align}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        // Clicking beside the text focuses the field, as a click inside a plain input would.
        if (event.defaultPrevented) return;
        // A popover opened from the addon isn't beside the text, though React sends its clicks here.
        if (!event.currentTarget.contains(event.target as Node)) return;
        if ((event.target as HTMLElement).closest("button, a, input, textarea, select")) return;
        event.preventDefault();
        event.currentTarget.parentElement
          ?.querySelector<HTMLElement>("[data-slot=input-group-control]")
          ?.focus();
      }}
      className={cn(addonVariants({ align }), className)}
      {...props}
    />
  );
}

/** Plain text in an addon, like a prefix, a unit or a character count. */
function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex items-center gap-2 text-sm text-muted-foreground [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

/** A small button inside an addon. Ghost by default, sized to fit inside the field. */
function InputGroupButton({
  className,
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<ButtonProps, "size"> & { size?: "xs" | "icon-xs" | "sm" }) {
  return (
    <Button
      data-size={size}
      variant={variant}
      size="sm"
      className={cn(
        "shadow-none focus-visible:ring-offset-0",
        size === "xs" && "h-6 gap-1 rounded-sm px-2 text-xs [&_svg]:size-3.5",
        size === "icon-xs" && "size-6 rounded-sm p-0 [&_svg]:size-3.5",
        size === "sm" && "h-8 px-2.5",
        className,
      )}
      {...props}
    />
  );
}

const controlClass =
  "flex-1 min-w-0 rounded-none border-0 bg-transparent shadow-none outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed";

function InputGroupInput({ className, ref, ...props }: React.ComponentProps<"input">) {
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeGroup(invalid, ref);
  return (
    <input
      ref={shake}
      data-slot="input-group-control"
      className={cn(controlClass, "h-full px-3 text-sm", className)}
      {...controlProps}
    />
  );
}

function InputGroupTextarea({ className, ref, ...props }: React.ComponentProps<"textarea">) {
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeGroup(invalid, ref);
  return (
    <textarea
      ref={shake}
      data-slot="input-group-control"
      className={cn(controlClass, "min-h-16 w-full resize-none px-3 py-2.5 text-sm", className)}
      {...controlProps}
    />
  );
}

/** Shakes the whole group, not just the control inside it, when the field turns invalid. */
function useShakeGroup<E extends HTMLElement>(invalid: boolean, ref?: React.Ref<E>) {
  const scope = useShakeOnInvalid<HTMLElement>(invalid);
  return React.useCallback(
    (node: E | null) => {
      // Refs attach before effects run, so the group is known by the time the shake fires.
      if (node) {
        (scope as { current: HTMLElement }).current =
          node.closest<HTMLElement>("[data-slot=input-group]") ?? node;
      }
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [scope, ref],
  );
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
};
