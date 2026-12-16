"use client";

import * as CollapsiblePrimitive from "@radix-ui/react-collapsible";
import { motion } from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Shows and hides a section in place, such as "Show 3 more" or an advanced settings group.
 *
 *   <Collapsible>
 *     <CollapsibleTrigger asChild><Button variant="ghost">Advanced</Button></CollapsibleTrigger>
 *     <CollapsibleContent>…</CollapsibleContent>
 *   </Collapsible>
 *
 * The content eases open to its natural height and folds shut again, and is hidden from the
 * keyboard and screen readers once closed. For several sections where one opens at a time,
 * use Accordion. Add CollapsibleChevron inside a trigger for an arrow that turns with it.
 */

const OpenContext = React.createContext(false);

type CollapsibleProps = React.ComponentProps<typeof CollapsiblePrimitive.Root>;

function Collapsible({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: CollapsibleProps) {
  // Track the open state here too, so the content can animate shut before hiding.
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  return (
    <OpenContext.Provider value={open}>
      <CollapsiblePrimitive.Root
        data-slot="collapsible"
        open={open}
        onOpenChange={(next) => {
          if (openProp === undefined) setUncontrolled(next);
          onOpenChange?.(next);
        }}
        {...props}
      />
    </OpenContext.Provider>
  );
}

function CollapsibleTrigger(props: React.ComponentProps<typeof CollapsiblePrimitive.Trigger>) {
  return <CollapsiblePrimitive.Trigger data-slot="collapsible-trigger" {...props} />;
}

/** An arrow that turns as its Collapsible opens and closes. */
function CollapsibleChevron({ className }: { className?: string }) {
  const open = React.useContext(OpenContext);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      data-slot="collapsible-chevron"
      className={cn(
        "size-4 shrink-0 [transition:rotate_var(--duration-slow)_var(--ease-spring)]",
        open && "rotate-180",
        className,
      )}
    >
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function CollapsibleContent({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof CollapsiblePrimitive.Content>, "forceMount" | "asChild">) {
  const open = React.useContext(OpenContext);
  // Closed content stays mounted so it can animate shut, then hides once it has folded away.
  const [folded, setFolded] = React.useState(!open);
  if (open && folded) setFolded(false);

  return (
    <CollapsiblePrimitive.Content forceMount asChild hidden={!open && folded} {...props}>
      <motion.div
        data-slot="collapsible-content"
        initial={false}
        animate={open ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
        transition={{
          height: { duration: duration.slow, ease: ease.smooth },
          opacity: { duration: open ? duration.slow : duration.fast, ease: ease.smooth },
        }}
        onAnimationComplete={() => {
          if (!open) setFolded(true);
        }}
        className="overflow-hidden"
      >
        <div className={className}>{children}</div>
      </motion.div>
    </CollapsiblePrimitive.Content>
  );
}

export {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  type CollapsibleProps,
  CollapsibleTrigger,
};
