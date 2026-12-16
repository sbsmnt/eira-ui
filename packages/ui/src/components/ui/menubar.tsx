"use client";

import * as MenuPrimitive from "@radix-ui/react-menubar";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A bar of menus, like an app's File, Edit and View. Radix handles the keyboard: arrow keys
 * move between menus and through items, and once one menu is open, hovering another opens
 * it instead. Eira adds a highlight that slides along the bar to the open menu, and the same
 * spring open, sliding item highlight and self-drawing checks as DropdownMenu.
 *
 *   <Menubar>
 *     <MenubarMenu>
 *       <MenubarTrigger>File</MenubarTrigger>
 *       <MenubarContent>
 *         <MenubarItem>New tab <MenubarShortcut>⌘T</MenubarShortcut></MenubarItem>
 *         <MenubarSeparator />
 *         <MenubarItem>Print…</MenubarItem>
 *       </MenubarContent>
 *     </MenubarMenu>
 *   </Menubar>
 *
 * Choosing an item closes the menu. To keep it open, e.g. while ticking several checkbox
 * items, call `event.preventDefault()` in the item's `onSelect`.
 */

type BarState = {
  value: string;
  /** The open menu right now, ahead of the next render. */
  current: React.RefObject<string>;
  /** True after a key press, until the next pointer press. */
  keyboard: React.RefObject<boolean>;
  /** Where the pointer last was. */
  pointer: React.RefObject<{ x: number; y: number }>;
  hovered: string | null;
  setHovered: (v: string | null) => void;
};
const BarContext = React.createContext<BarState>({
  value: "",
  current: { current: "" },
  keyboard: { current: false },
  pointer: { current: { x: Number.NaN, y: Number.NaN } },
  hovered: null,
  setHovered: () => {},
});
const MenuContext = React.createContext<{ value: string; open: boolean }>({
  value: "",
  open: false,
});
/** Whether the content of the menu or submenu around it is open. */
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

type MenubarProps = React.ComponentProps<typeof MenuPrimitive.Root>;

function Menubar({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  className,
  children,
  ...props
}: MenubarProps) {
  // Track which menu is open here too, so its content can play its exit animation.
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const [hovered, setHovered] = React.useState<string | null>(null);
  const current = React.useRef(value);
  React.useLayoutEffect(() => {
    current.current = value;
  }, [value]);
  const keyboard = React.useRef(false);
  const pointer = React.useRef({ x: Number.NaN, y: Number.NaN });
  React.useEffect(() => {
    const track = (event: PointerEvent) => {
      if (event.type === "pointerdown") keyboard.current = false;
      pointer.current = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener("pointermove", track, true);
    window.addEventListener("pointerdown", track, true);
    return () => {
      window.removeEventListener("pointermove", track, true);
      window.removeEventListener("pointerdown", track, true);
    };
  }, []);
  const group = React.useId();
  return (
    <BarContext.Provider value={{ value, current, keyboard, pointer, hovered, setHovered }}>
      <MenuPrimitive.Root
        data-slot="menubar"
        value={value}
        onValueChange={(next) => {
          current.current = next;
          if (valueProp === undefined) setUncontrolled(next);
          onValueChange?.(next);
        }}
        onPointerLeave={() => setHovered(null)}
        // Keys pressed in the menus bubble here through their portals.
        onKeyDownCapture={() => {
          keyboard.current = true;
        }}
        className={cn(
          "flex h-10 w-fit items-center gap-0.5 rounded-lg border bg-surface p-1 text-surface-foreground shadow-xs",
          className,
        )}
        {...props}
      >
        <LayoutGroup id={group}>{children}</LayoutGroup>
      </MenuPrimitive.Root>
    </BarContext.Provider>
  );
}

function MenubarMenu({
  value: valueProp,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Menu>) {
  const fallback = React.useId();
  const value = valueProp ?? fallback;
  const bar = React.useContext(BarContext);
  const open = bar.value === value;
  return (
    <MenuContext.Provider value={{ value, open }}>
      <OpenContext.Provider value={open}>
        <MenuPrimitive.Menu value={value} {...props} />
      </OpenContext.Provider>
    </MenuContext.Provider>
  );
}

function MenubarTrigger({
  className,
  children,
  onPointerEnter,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Trigger>) {
  const bar = React.useContext(BarContext);
  const menu = React.useContext(MenuContext);
  // The pill sits on the open menu, or on the hovered one while none is open.
  const lit = bar.value ? menu.open : bar.hovered === menu.value;
  return (
    <MenuPrimitive.Trigger
      data-slot="menubar-trigger"
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        // Switching menus by keyboard can make the browser report the resting pointer as
        // entering the trigger under it, which would reopen that menu. A real hover comes with a
        // new pointer position.
        const { x, y } = bar.pointer.current;
        bar.pointer.current = { x: event.clientX, y: event.clientY };
        if (bar.keyboard.current && event.clientX === x && event.clientY === y) {
          event.preventDefault();
          return;
        }
        bar.setHovered(menu.value);
      }}
      className={cn(
        "relative flex h-full cursor-default items-center rounded-md px-3 text-sm font-medium outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-ring data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {lit && (
        <motion.span
          layoutId="menubar-trigger-highlight"
          aria-hidden="true"
          transition={spring.snappy}
          className="absolute inset-0 rounded-md bg-accent"
        />
      )}
      <span className="relative">{children}</span>
    </MenuPrimitive.Trigger>
  );
}

function MenubarGroup(props: React.ComponentProps<typeof MenuPrimitive.Group>) {
  return <MenuPrimitive.Group data-slot="menubar-group" {...props} />;
}

function MenubarRadioGroup(props: React.ComponentProps<typeof MenuPrimitive.RadioGroup>) {
  return <MenuPrimitive.RadioGroup data-slot="menubar-radio-group" {...props} />;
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
  "z-50 max-h-(--radix-menubar-content-available-height) min-w-48 overflow-x-hidden overflow-y-auto",
  "origin-(--radix-menubar-content-transform-origin) rounded-lg border bg-surface p-1 text-surface-foreground shadow-lg outline-none",
);

const enter = { opacity: 1, scale: 1, transition: spring.snappy };
const leave = {
  opacity: 0,
  scale: 0.97,
  transition: { duration: duration.fast, ease: ease.smooth },
};

type MenubarContentProps = React.ComponentProps<typeof MenuPrimitive.Content> & {
  /** Props for the portal, e.g. a `container` to render into. Rarely needed. */
  portalProps?: React.ComponentProps<typeof MenuPrimitive.Portal>;
};

function MenubarContent({
  className,
  align = "start",
  sideOffset = 8,
  alignOffset = -4,
  collisionPadding = 8,
  portalProps,
  onInteractOutside,
  children,
  ...props
}: MenubarContentProps) {
  const open = React.useContext(OpenContext);
  const bar = React.useContext(BarContext);
  const menu = React.useContext(MenuContext);
  return (
    <AnimatePresence>
      {open && (
        <MenuPrimitive.Portal forceMount {...portalProps}>
          <MenuPrimitive.Content
            forceMount
            asChild
            align={align}
            sideOffset={sideOffset}
            alignOffset={alignOffset}
            collisionPadding={collisionPadding}
            onInteractOutside={(event) => {
              onInteractOutside?.(event);
              // Moving to the next menu blurs this one before it re-renders as closed. A menu
              // that's no longer the open one mustn't close the bar, which would close its
              // replacement too.
              if (bar.current.current !== menu.value) event.preventDefault();
            }}
            {...props}
          >
            <motion.div
              data-slot="menubar-content"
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

type MenubarItemProps = React.ComponentProps<typeof MenuPrimitive.Item> & {
  /** Line the text up with items that have a check or icon in front. */
  inset?: boolean;
  variant?: "default" | "destructive";
};

function MenubarItem({
  className,
  inset,
  variant = "default",
  onFocus,
  children,
  ...props
}: MenubarItemProps) {
  const highlight = useHighlight(onFocus);
  return (
    <MenuPrimitive.Item
      data-slot="menubar-item"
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

function MenubarCheckboxItem({
  className,
  onFocus,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.CheckboxItem>) {
  const highlight = useHighlight(onFocus);
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="menubar-checkbox-item"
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

function MenubarRadioItem({
  className,
  onFocus,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.RadioItem>) {
  const highlight = useHighlight(onFocus);
  return (
    <MenuPrimitive.RadioItem
      data-slot="menubar-radio-item"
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

function MenubarLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Label> & { inset?: boolean }) {
  return (
    <MenuPrimitive.Label
      data-slot="menubar-label"
      data-inset={inset || undefined}
      className={cn(
        "px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground data-inset:pl-8",
        className,
      )}
      {...props}
    />
  );
}

function MenubarSeparator({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Separator>) {
  return (
    <MenuPrimitive.Separator
      data-slot="menubar-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

/** A shortcut shown at the end of an item. It's a hint only: wire up the keys yourself. */
function MenubarShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="menubar-shortcut"
      className={cn("ml-auto pl-4 text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    />
  );
}

const SubOpenContext = React.createContext(false);

function MenubarSub({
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

function MenubarSubTrigger({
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
      data-slot="menubar-sub-trigger"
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

function MenubarSubContent({
  className,
  sideOffset = 6,
  collisionPadding = 8,
  onInteractOutside,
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
            onInteractOutside={(event) => {
              onInteractOutside?.(event);
              if (!open) event.preventDefault();
            }}
            {...props}
          >
            <motion.div
              data-slot="menubar-sub-content"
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
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  type MenubarContentProps,
  MenubarGroup,
  MenubarItem,
  type MenubarItemProps,
  MenubarLabel,
  MenubarMenu,
  type MenubarProps,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
};
