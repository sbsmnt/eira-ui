"use client";

import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import * as React from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Asks the user to confirm before something that can't easily be undone, like deleting a
 * project. Unlike Dialog it can't be dismissed by clicking outside: the panel pulses to say a
 * choice is needed. Escape and Cancel still close it, and focus starts on Cancel.
 *
 *   <AlertDialog>
 *     <AlertDialogTrigger asChild><Button variant="destructive">Delete</Button></AlertDialogTrigger>
 *     <AlertDialogContent>
 *       <AlertDialogHeader>
 *         <AlertDialogTitle>Delete project?</AlertDialogTitle>
 *         <AlertDialogDescription>…</AlertDialogDescription>
 *       </AlertDialogHeader>
 *       <AlertDialogFooter>
 *         <AlertDialogCancel>Cancel</AlertDialogCancel>
 *         <AlertDialogAction variant="destructive" onClick={remove}>Delete</AlertDialogAction>
 *       </AlertDialogFooter>
 *     </AlertDialogContent>
 *   </AlertDialog>
 *
 * When the action's onClick returns a promise, the dialog stays open with a spinner on the
 * action until it settles: it closes if the promise resolves, and shakes and stays open if it
 * rejects, so the user can try again.
 */

type AlertDialogState = {
  open: boolean;
  setOpen: (open: boolean) => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  panel: React.RefObject<HTMLDivElement | null>;
  nudge: (kind: "pulse" | "shake") => void;
};

const AlertDialogContext = React.createContext<AlertDialogState | null>(null);

function useAlertDialog(part: string) {
  const state = React.useContext(AlertDialogContext);
  if (!state) throw new Error(`<${part}> must be inside <AlertDialog>.`);
  return state;
}

type AlertDialogProps = React.ComponentProps<typeof AlertDialogPrimitive.Root>;

function AlertDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: AlertDialogProps) {
  // Track the open state here too, so the content can play its exit animation.
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const [busy, setBusy] = React.useState(false);
  const [panel, animate] = useAnimate<HTMLDivElement>();

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  };

  const nudge = (kind: "pulse" | "shake") => {
    if (!panel.current) return;
    if (kind === "pulse") {
      animate(panel.current, { scale: [1, 1.025, 0.995, 1] }, { duration: 0.36, ease: "easeOut" });
    } else {
      animate(panel.current, { x: [0, -8, 7, -5, 3, 0] }, { duration: 0.4, ease: "easeOut" });
    }
  };

  return (
    <AlertDialogContext.Provider value={{ open, setOpen, busy, setBusy, panel, nudge }}>
      <AlertDialogPrimitive.Root
        open={open}
        onOpenChange={(next) => {
          // Don't close halfway through the action.
          if (!next && busy) return;
          setOpen(next);
        }}
        {...props}
      />
    </AlertDialogContext.Provider>
  );
}

function AlertDialogTrigger(props: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
}

type AlertDialogContentProps = React.ComponentProps<typeof AlertDialogPrimitive.Content> & {
  /** Panel width. */
  size?: "sm" | "md";
  /** Props for the portal, e.g. a `container` to render into. Rarely needed. */
  portalProps?: React.ComponentProps<typeof AlertDialogPrimitive.Portal>;
};

function AlertDialogContent({
  className,
  size = "sm",
  portalProps,
  onEscapeKeyDown,
  children,
  ...props
}: AlertDialogContentProps) {
  const { open, busy, panel, nudge } = useAlertDialog("AlertDialogContent");

  return (
    <AnimatePresence>
      {open && (
        <AlertDialogPrimitive.Portal forceMount {...portalProps}>
          <AlertDialogPrimitive.Overlay
            forceMount
            data-slot="alert-dialog-overlay"
            // A click outside doesn't close an alert dialog; it pulses to ask for a choice,
            // and focus stays where it was.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => nudge("pulse")}
            className={cn(
              "fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] dark:bg-black/60",
              "transition-opacity duration-(--duration-base) ease-(--ease-smooth) starting:opacity-0 data-[state=closed]:opacity-0 data-[state=closed]:duration-(--duration-fast)",
            )}
          />
          <AlertDialogPrimitive.Content
            forceMount
            asChild
            onEscapeKeyDown={(event) => {
              onEscapeKeyDown?.(event);
              if (busy) {
                event.preventDefault();
                nudge("pulse");
              }
            }}
            {...props}
          >
            <motion.div
              data-slot="alert-dialog-content"
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: spring.smooth }}
              exit={{
                opacity: 0,
                scale: 0.97,
                y: 6,
                transition: { duration: duration.fast, ease: ease.smooth },
              }}
              // inset-0 + m-auto + h-fit centres it without a transform, which Motion owns.
              // Clicks pass through the empty space around the panel to the overlay.
              className={cn(
                "pointer-events-none fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] outline-none",
                size === "sm" ? "max-w-md" : "max-w-lg",
              )}
            >
              <div
                ref={panel}
                className={cn(
                  "pointer-events-auto grid max-h-[inherit] gap-5 overflow-y-auto rounded-xl border bg-surface p-6 text-surface-foreground shadow-xl",
                  className,
                )}
              >
                {children}
              </div>
            </motion.div>
          </AlertDialogPrimitive.Content>
        </AlertDialogPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        "grid gap-1.5 has-data-[slot=alert-dialog-media]:grid-cols-[auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-4",
        className,
      )}
      {...props}
    />
  );
}

/** An icon beside the title that pops in as the dialog opens. */
function AlertDialogMedia({
  className,
  variant = "default",
  children,
}: {
  className?: string;
  variant?: "default" | "destructive";
  children: React.ReactNode;
}) {
  return (
    <motion.div
      data-slot="alert-dialog-media"
      data-variant={variant}
      initial={{ scale: 0.4, opacity: 0, rotate: -12 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ ...spring.bouncy, delay: 0.06 }}
      className={cn(
        "row-span-2 flex size-10 items-center justify-center rounded-full bg-muted text-foreground [&_svg]:size-5",
        "data-[variant=destructive]:bg-destructive/10 data-[variant=destructive]:text-destructive",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("self-end text-lg leading-snug font-semibold", className)}
      {...props}
    />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

type AlertDialogActionProps = Omit<ButtonProps, "onClick" | "asChild"> & {
  /** Return a promise to keep the dialog open, with a spinner, until it settles. */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => unknown;
};

function AlertDialogAction({ onClick, loading, ...props }: AlertDialogActionProps) {
  const { busy, setBusy, setOpen, nudge } = useAlertDialog("AlertDialogAction");
  return (
    <AlertDialogPrimitive.Action asChild>
      <Button
        data-slot="alert-dialog-action"
        loading={busy || loading}
        onClick={(event) => {
          const result = onClick?.(event);
          if (!(result instanceof Promise)) return;
          // Radix closes on click; wait for the work instead.
          event.preventDefault();
          setBusy(true);
          result.then(
            () => {
              setBusy(false);
              setOpen(false);
            },
            () => {
              setBusy(false);
              nudge("shake");
            },
          );
        }}
        {...props}
      />
    </AlertDialogPrimitive.Action>
  );
}

function AlertDialogCancel({ variant = "outline", disabled, ...props }: ButtonProps) {
  const { busy } = useAlertDialog("AlertDialogCancel");
  return (
    <AlertDialogPrimitive.Cancel asChild>
      <Button
        data-slot="alert-dialog-cancel"
        variant={variant}
        disabled={busy || disabled}
        {...props}
      />
    </AlertDialogPrimitive.Cancel>
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  type AlertDialogActionProps,
  AlertDialogCancel,
  AlertDialogContent,
  type AlertDialogContentProps,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  type AlertDialogProps,
  AlertDialogTitle,
  AlertDialogTrigger,
};
