"use client";

import * as HoverCardPrimitive from "@radix-ui/react-hover-card";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A preview that opens while the pointer rests on a link, such as a profile card on an
 * @mention. It rises from the link with a spring and fades out when the pointer leaves.
 *
 *   <HoverCard>
 *     <HoverCardTrigger asChild><a href="/ana">@ana</a></HoverCardTrigger>
 *     <HoverCardContent>…</HoverCardContent>
 *   </HoverCard>
 *
 * It opens on hover and on keyboard focus, but not on touch: keep anything people need
 * reachable another way, since it's only a preview.
 */

const OpenContext = React.createContext(false);

type HoverCardProps = React.ComponentProps<typeof HoverCardPrimitive.Root>;

function HoverCard({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  openDelay = 400,
  closeDelay = 200,
  ...props
}: HoverCardProps) {
  // Track the open state here too, so the content can play its exit animation.
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  return (
    <OpenContext.Provider value={open}>
      <HoverCardPrimitive.Root
        open={open}
        openDelay={openDelay}
        closeDelay={closeDelay}
        onOpenChange={(next) => {
          if (openProp === undefined) setUncontrolled(next);
          onOpenChange?.(next);
        }}
        {...props}
      />
    </OpenContext.Provider>
  );
}

function HoverCardTrigger(props: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  return <HoverCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />;
}

type HoverCardContentProps = React.ComponentProps<typeof HoverCardPrimitive.Content> & {
  /** Props for the portal, e.g. a `container` to render into. Rarely needed. */
  portalProps?: React.ComponentProps<typeof HoverCardPrimitive.Portal>;
};

const offsets = { top: [0, 6], bottom: [0, -6], left: [6, 0], right: [-6, 0] } as const;

function HoverCardContent({
  className,
  side = "bottom",
  align = "center",
  sideOffset = 8,
  collisionPadding = 8,
  portalProps,
  children,
  ...props
}: HoverCardContentProps) {
  const open = React.useContext(OpenContext);
  const [x, y] = offsets[side];

  return (
    <AnimatePresence>
      {open && (
        <HoverCardPrimitive.Portal forceMount {...portalProps}>
          <HoverCardPrimitive.Content
            forceMount
            asChild
            side={side}
            align={align}
            sideOffset={sideOffset}
            collisionPadding={collisionPadding}
            {...props}
          >
            <motion.div
              data-slot="hover-card-content"
              initial={{ opacity: 0, scale: 0.96, x, y }}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0, transition: spring.smooth }}
              exit={{
                opacity: 0,
                scale: 0.98,
                transition: { duration: duration.fast, ease: ease.smooth },
              }}
              className={cn(
                "z-50 w-72 origin-(--radix-hover-card-content-transform-origin) rounded-xl border bg-surface p-4 text-sm text-surface-foreground shadow-lg outline-none",
                className,
              )}
            >
              {children}
            </motion.div>
          </HoverCardPrimitive.Content>
        </HoverCardPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

export {
  HoverCard,
  HoverCardContent,
  type HoverCardContentProps,
  type HoverCardProps,
  HoverCardTrigger,
};
