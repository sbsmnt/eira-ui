"use client";

import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { motion } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Sections that open and close in place, for FAQs, settings groups and long details.
 *
 *   <Accordion type="single" collapsible defaultValue="shipping">
 *     <AccordionItem value="shipping">
 *       <AccordionTrigger>How long does shipping take?</AccordionTrigger>
 *       <AccordionContent>Two to four working days.</AccordionContent>
 *     </AccordionItem>
 *   </Accordion>
 *
 * Panels unfold to their height while their content fades in, and the chevron turns with a
 * spring. `type="multiple"` lets several stay open. Arrow keys, Home and End move between
 * the headers.
 */

const OpenValuesContext = React.createContext<string[]>([]);
const ItemValueContext = React.createContext<string>("");

type AccordionProps = React.ComponentProps<typeof AccordionPrimitive.Root>;

const asArray = (value: string | string[] | undefined) =>
  value === undefined ? [] : Array.isArray(value) ? value : value ? [value] : [];

function Accordion({ className, ...props }: AccordionProps) {
  // Track which items are open, so the content can animate closed rather than vanish.
  const [uncontrolled, setUncontrolled] = React.useState(() => asArray(props.defaultValue));
  const controlled = props.value !== undefined;
  const open = controlled ? asArray(props.value) : uncontrolled;

  const onValueChange = (next: string & string[]) => {
    if (!controlled) setUncontrolled(asArray(next));
    props.onValueChange?.(next);
  };

  return (
    <OpenValuesContext.Provider value={open}>
      <AccordionPrimitive.Root
        data-slot="accordion"
        className={cn("w-full", className)}
        {...({ ...props, onValueChange } as AccordionProps)}
      />
    </OpenValuesContext.Provider>
  );
}

function AccordionItem({
  className,
  value,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <ItemValueContext.Provider value={value}>
      <AccordionPrimitive.Item
        data-slot="accordion-item"
        value={value}
        className={cn("border-b last:border-b-0", className)}
        {...props}
      />
    </ItemValueContext.Provider>
  );
}

function useItemOpen() {
  const value = React.useContext(ItemValueContext);
  return React.useContext(OpenValuesContext).includes(value);
}

function AccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  const open = useItemOpen();
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group/accordion-trigger flex flex-1 items-start justify-between gap-4 rounded-md py-4 text-left text-sm font-medium",
          "transition-colors duration-(--duration-fast) ease-(--ease-smooth) hover:text-foreground/80",
          "outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0",
          className,
        )}
        {...props}
      >
        {children}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4 translate-y-0.5 text-muted-foreground"
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={spring.snappy}
        >
          <path d="m6 9 6 6 6-6" />
        </motion.svg>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof AccordionPrimitive.Content>, "forceMount" | "asChild">) {
  const open = useItemOpen();
  // Closed panels stay mounted so they can animate shut, then hide once they've folded away.
  const [folded, setFolded] = React.useState(!open);
  if (open && folded) setFolded(false);

  return (
    <AccordionPrimitive.Content forceMount asChild hidden={!open && folded} {...props}>
      <motion.div
        data-slot="accordion-content"
        initial={false}
        animate={open ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
        transition={{
          height: { duration: duration.slow, ease: ease.smooth },
          opacity: { duration: open ? duration.slow : duration.fast, ease: ease.smooth },
        }}
        onAnimationComplete={() => {
          if (!open) setFolded(true);
        }}
        className="overflow-hidden text-sm"
      >
        <div className={cn("pb-4 text-muted-foreground", className)}>{children}</div>
      </motion.div>
    </AccordionPrimitive.Content>
  );
}

export { Accordion, AccordionContent, AccordionItem, type AccordionProps, AccordionTrigger };
