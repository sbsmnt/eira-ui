"use client";

import * as MenuPrimitive from "@radix-ui/react-dropdown-menu";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A menu of actions that opens from a button. Keyboard, typeahead and submenus come from
 * Radix; Eira adds a spring open, a highlight that slides between items and checks that draw
 * themselves in.
 *
 *   <DropdownMenu>
 *     <DropdownMenuTrigger asChild><Button>Options</Button></DropdownMenuTrigger>
 *     <DropdownMenuContent>
 *       <DropdownMenuLabel>Project</DropdownMenuLabel>
 *       <DropdownMenuItem>Rename <DropdownMenuShortcut>⌘R</DropdownMenuShortcut></DropdownMenuItem>
 *       <DropdownMenuSeparator />
 *       <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
 *     </DropdownMenuContent>
 *   </DropdownMenu>
 *
 * Choosing an item closes the menu. To keep it open, e.g. while ticking several checkbox
 * items, call `event.preventDefault()` in the item's `onSelect`.
 */

const OpenContext = React.createContext(false);

/** Tracks open state alongside Radix, so content can play its exit animation. */
function useTrackedOpen(
  openProp: boolean | undefined,
  defaultOpen: boolean,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  };
  return [open, setOpen] as const;
}

type DropdownMenuProps = React.ComponentProps<typeof MenuPrimitive.Root>;

function DropdownMenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: DropdownMenuProps) {
  const [open, setOpen] = useTrackedOpen(openProp, defaultOpen, onOpenChange);
  return (
    <OpenContext.Provider value={open}>
      <MenuPrimitive.Root open={open} onOpenChange={setOpen} {...props} />
    </OpenContext.Provider>
  );
}

function DropdownMenuTrigger(props: React.ComponentProps<typeof MenuPrimitive.Trigger>) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}

function DropdownMenuGroup(props: React.ComponentProps<typeof MenuPrimitive.Group>) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

function DropdownMenuRadioGroup(props: React.ComponentProps<typeof MenuPrimitive.RadioGroup>) {
  return <MenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />;
}

type Highlight = { id: string | null; set: (id: string | null) => void };
const HighlightContext = React.createContext<Highlight | null>(null);

/** The highlight follows focus, which Radix moves to the item under the pointer. */
function useHighlight<E extends HTMLElement>(onFocus?: React.FocusEventHandler<E>) {
  const highlight = React.useContext(HighlightContext);
  const id = React.useId();
  return {
    highlighted: highlight?.id === id,
    onFocus: (event: React.FocusEvent<E>) => {
      highlight?.set(id);
      onFocus?.(event);
    },
  };
}

/** Holds one sliding highlight for a menu or submenu, cleared when the pointer leaves. */
function HighlightLayer({ children }: { children: React.ReactNode }) {
  const [id, set] = React.useState<string | null>(null);
  const layoutId = React.useId();
  return (
    <HighlightContext.Provider value={{ id, set }}>
      <div className="contents" onPointerLeave={() => set(null)}>
        <LayoutGroup id={layoutId}>{children}</LayoutGroup>
      </div>
    </HighlightContext.Provider>
  );
}

const contentClassName = cn(
  "z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-48 overflow-x-hidden overflow-y-auto",
  "origin-(--radix-dropdown-menu-content-transform-origin) rounded-lg border bg-surface p-1 text-surface-foreground shadow-lg outline-none",
);

const enter = { opacity: 1, scale: 1, transition: spring.snappy };
const leave = {
  opacity: 0,
  scale: 0.97,
  transition: { duration: duration.fast, ease: ease.smooth },
};

type DropdownMenuContentProps = React.ComponentProps<typeof MenuPrimitive.Content> & {
  /** Props for the portal, e.g. a `container` to render into. Rarely needed. */
  portalProps?: React.ComponentProps<typeof MenuPrimitive.Portal>;
};

function DropdownMenuContent({
  className,
  align = "start",
  sideOffset = 6,
  collisionPadding = 8,
  portalProps,
  children,
  ...props
}: DropdownMenuContentProps) {
  const open = React.useContext(OpenContext);
  return (
    <AnimatePresence>
      {open && (
        <MenuPrimitive.Portal forceMount {...portalProps}>
          <MenuPrimitive.Content
            forceMount
            asChild
            align={align}
            sideOffset={sideOffset}
            collisionPadding={collisionPadding}
            {...props}
          >
            <motion.div
              data-slot="dropdown-menu-content"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={enter}
              exit={leave}
              className={cn(contentClassName, className)}
            >
              <HighlightLayer>{children}</HighlightLayer>
            </motion.div>
          </MenuPrimitive.Content>
        </MenuPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

const itemClassName = cn(
  "group/item relative flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none select-none",
  "data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:pl-8",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg:not([class*='text-'])]:text-muted-foreground",
  "data-[variant=destructive]:text-destructive data-[variant=destructive]:[&_svg:not([class*='text-'])]:text-destructive",
);

function ItemHighlight({ show }: { show: boolean }) {
  return show ? (
    <motion.span
      layoutId="menu-highlight"
      aria-hidden="true"
      transition={spring.snappy}
      className="absolute inset-0 rounded-md bg-accent group-data-[variant=destructive]/item:bg-destructive/10"
    />
  ) : null;
}

/** Lays the item's own content over the highlight. */
function ItemBody({ children }: { children: React.ReactNode }) {
  return <span className="relative flex min-w-0 flex-1 items-center gap-2">{children}</span>;
}

type DropdownMenuItemProps = React.ComponentProps<typeof MenuPrimitive.Item> & {
  /** Line the text up with items that have a check or icon in front. */
  inset?: boolean;
  variant?: "default" | "destructive";
};

function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  onFocus,
  children,
  ...props
}: DropdownMenuItemProps) {
  const highlight = useHighlight(onFocus);
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset || undefined}
      data-variant={variant}
      onFocus={highlight.onFocus}
      className={cn(itemClassName, className)}
      {...props}
    >
      <ItemHighlight show={highlight.highlighted} />
      <ItemBody>{children}</ItemBody>
    </MenuPrimitive.Item>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 text-primary"
    >
      <motion.path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
      />
    </svg>
  );
}

function DropdownMenuCheckboxItem({
  className,
  onFocus,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.CheckboxItem>) {
  const highlight = useHighlight(onFocus);
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset
      onFocus={highlight.onFocus}
      className={cn(itemClassName, className)}
      {...props}
    >
      <ItemHighlight show={highlight.highlighted} />
      <span className="absolute left-2 flex size-4 items-center justify-center">
        <MenuPrimitive.ItemIndicator>
          <CheckIcon />
        </MenuPrimitive.ItemIndicator>
      </span>
      <ItemBody>{children}</ItemBody>
    </MenuPrimitive.CheckboxItem>
  );
}

function DropdownMenuRadioItem({
  className,
  onFocus,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.RadioItem>) {
  const highlight = useHighlight(onFocus);
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset
      onFocus={highlight.onFocus}
      className={cn(itemClassName, className)}
      {...props}
    >
      <ItemHighlight show={highlight.highlighted} />
      <span className="absolute left-2 flex size-4 items-center justify-center">
        <MenuPrimitive.ItemIndicator asChild>
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={spring.bouncy}
            className="size-2 rounded-full bg-primary"
          />
        </MenuPrimitive.ItemIndicator>
      </span>
      <ItemBody>{children}</ItemBody>
    </MenuPrimitive.RadioItem>
  );
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Label> & { inset?: boolean }) {
  return (
    <MenuPrimitive.Label
      data-slot="dropdown-menu-label"
      data-inset={inset || undefined}
      className={cn(
        "px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground data-inset:pl-8",
        className,
      )}
      {...props}
    />
  );
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Separator>) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

/** A shortcut shown at the end of an item. It's a hint only: wire up the keys yourself. */
function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn("ml-auto pl-4 text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    />
  );
}

const SubOpenContext = React.createContext(false);

function DropdownMenuSub({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Sub>) {
  const [open, setOpen] = useTrackedOpen(openProp, defaultOpen, onOpenChange);
  return (
    <SubOpenContext.Provider value={open}>
      <MenuPrimitive.Sub open={open} onOpenChange={setOpen} {...props} />
    </SubOpenContext.Provider>
  );
}

function DropdownMenuSubTrigger({
  className,
  inset,
  onFocus,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.SubTrigger> & { inset?: boolean }) {
  const highlight = useHighlight(onFocus);
  const open = React.useContext(SubOpenContext);
  return (
    <MenuPrimitive.SubTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset || undefined}
      onFocus={highlight.onFocus}
      className={cn(itemClassName, className)}
      {...props}
    >
      {/* The pointer leaves this menu for the submenu, so the open state keeps it lit. */}
      <ItemHighlight show={highlight.highlighted || open} />
      <ItemBody>{children}</ItemBody>
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ x: open ? 2 : 0 }}
        transition={spring.snappy}
        className="relative ml-auto"
      >
        <path d="m6 4 4 4-4 4" />
      </motion.svg>
    </MenuPrimitive.SubTrigger>
  );
}

function DropdownMenuSubContent({
  className,
  sideOffset = 6,
  collisionPadding = 8,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.SubContent>) {
  const open = React.useContext(SubOpenContext);
  return (
    <AnimatePresence>
      {open && (
        <MenuPrimitive.Portal forceMount>
          <MenuPrimitive.SubContent
            forceMount
            asChild
            sideOffset={sideOffset}
            alignOffset={-5}
            collisionPadding={collisionPadding}
            {...props}
          >
            <motion.div
              data-slot="dropdown-menu-sub-content"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={enter}
              exit={leave}
              className={cn(contentClassName, className)}
            >
              <HighlightLayer>{children}</HighlightLayer>
            </motion.div>
          </MenuPrimitive.SubContent>
        </MenuPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  type DropdownMenuContentProps,
  DropdownMenuGroup,
  DropdownMenuItem,
  type DropdownMenuItemProps,
  DropdownMenuLabel,
  type DropdownMenuProps,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
};
