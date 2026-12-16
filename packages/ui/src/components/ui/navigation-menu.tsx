"use client";

import * as NavigationMenuPrimitive from "@radix-ui/react-navigation-menu";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A site's top navigation, where some links open a panel of further links on hover or click.
 * Radix handles the keyboard, hover intent and the open/close delays.
 *
 *   <NavigationMenu>
 *     <NavigationMenuList>
 *       <NavigationMenuItem>
 *         <NavigationMenuTrigger>Components</NavigationMenuTrigger>
 *         <NavigationMenuContent>
 *           <NavigationMenuLink href="/button">Button</NavigationMenuLink>
 *         </NavigationMenuContent>
 *       </NavigationMenuItem>
 *       <NavigationMenuItem>
 *         <NavigationMenuLink href="/docs" className={navigationMenuTriggerStyle}>Docs</NavigationMenuLink>
 *       </NavigationMenuItem>
 *     </NavigationMenuList>
 *   </NavigationMenu>
 *
 * Every item's panel opens in one shared frame that eases to the size of the panel inside.
 * Moving between items slides the new panel in from the side you moved towards, and a pill
 * glides along the bar under the pointer.
 */

type NavState = {
  value: string;
  /** The open item before the latest change; "" when the menu was closed. */
  from: string;
  hovered: string | null;
  setHovered: (value: string | null) => void;
  list: React.RefObject<HTMLUListElement | null>;
};

const NavContext = React.createContext<NavState>({
  value: "",
  from: "",
  hovered: null,
  setHovered: () => {},
  list: { current: null },
});
const ItemContext = React.createContext("");

type NavigationMenuProps = React.ComponentProps<typeof NavigationMenuPrimitive.Root> & {
  /** Render the shared panel frame. Turn off to place NavigationMenuViewport yourself. */
  viewport?: boolean;
};

function NavigationMenu({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  viewport = true,
  className,
  children,
  ...props
}: NavigationMenuProps) {
  const [state, setState] = React.useState({ value: defaultValue, from: "" });
  const value = valueProp ?? state.value;
  // Remember where a controlled value came from, too.
  const [seen, setSeen] = React.useState(value);
  if (seen !== value) {
    setSeen(value);
    setState({ value, from: seen });
  }
  const [hovered, setHovered] = React.useState<string | null>(null);
  const list = React.useRef<HTMLUListElement>(null);

  return (
    <NavContext.Provider value={{ value, from: state.from, hovered, setHovered, list }}>
      <NavigationMenuPrimitive.Root
        data-slot="navigation-menu"
        value={value}
        onValueChange={(next) => {
          if (valueProp === undefined) setState((current) => ({ ...current, value: next }));
          onValueChange?.(next);
        }}
        className={cn("relative z-10 flex max-w-max flex-1 items-center justify-center", className)}
        {...props}
      >
        {children}
        {viewport && <NavigationMenuViewport />}
      </NavigationMenuPrimitive.Root>
    </NavContext.Provider>
  );
}

function NavigationMenuList({
  className,
  children,
  onPointerLeave,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.List>) {
  const nav = React.useContext(NavContext);
  const group = React.useId();
  return (
    <NavigationMenuPrimitive.List
      ref={nav.list}
      data-slot="navigation-menu-list"
      onPointerLeave={(event) => {
        nav.setHovered(null);
        onPointerLeave?.(event);
      }}
      className={cn("group flex flex-1 list-none items-center justify-center gap-1", className)}
      {...props}
    >
      <LayoutGroup id={group}>{children}</LayoutGroup>
    </NavigationMenuPrimitive.List>
  );
}

function NavigationMenuItem({
  value: valueProp,
  className,
  children,
  onPointerEnter,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Item>) {
  const fallback = React.useId();
  const value = valueProp ?? fallback;
  const nav = React.useContext(NavContext);
  return (
    <ItemContext.Provider value={value}>
      <NavigationMenuPrimitive.Item
        data-slot="navigation-menu-item"
        data-value={value}
        value={value}
        onPointerEnter={(event) => {
          nav.setHovered(value);
          onPointerEnter?.(event);
        }}
        className={cn("relative", className)}
        {...props}
      >
        <Pill />
        {children}
      </NavigationMenuPrimitive.Item>
    </ItemContext.Provider>
  );
}

/** The pill that glides along the bar: under the open item, or the hovered one while none is open. */
function Pill() {
  const nav = React.useContext(NavContext);
  const item = React.useContext(ItemContext);
  const lit = nav.value ? nav.value === item : nav.hovered === item;
  return lit ? (
    <motion.span
      layoutId="navigation-menu-pill"
      aria-hidden="true"
      transition={spring.snappy}
      className="absolute inset-0 rounded-md bg-accent"
    />
  ) : null;
}

/** Styles for a top-level link, so it matches the triggers beside it. */
const navigationMenuTriggerStyle = cn(
  "relative z-[1] inline-flex h-9 w-max cursor-pointer items-center justify-center gap-1 rounded-md px-4 text-sm font-medium outline-none select-none",
  "text-foreground/80 transition-colors duration-(--duration-fast) hover:text-foreground data-[state=open]:text-foreground data-active:text-foreground",
  "focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
);

function NavigationMenuTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Trigger>) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={cn(navigationMenuTriggerStyle, "group/trigger", className)}
      {...props}
    >
      <span className="relative">{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="relative size-3.5 text-muted-foreground [transition:rotate_var(--duration-slow)_var(--ease-spring)] group-data-[state=open]/trigger:rotate-180"
      >
        <path d="m4 6 4 4 4-4" />
      </svg>
    </NavigationMenuPrimitive.Trigger>
  );
}

function NavigationMenuContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Content>) {
  const nav = React.useContext(NavContext);
  const item = React.useContext(ItemContext);
  const reduced = useReducedMotion();

  // Radix mounts the panel inside the shared frame when its item opens, so `initial` is read
  // then: work out here which side it should come in from.
  let offset = 0;
  if (nav.value === item && nav.from && nav.from !== item && !reduced) {
    const order = Array.from(
      nav.list.current?.querySelectorAll<HTMLElement>("[data-slot=navigation-menu-item]") ?? [],
    ).map((node) => node.dataset.value);
    offset = order.indexOf(item) > order.indexOf(nav.from) ? 48 : -48;
  }

  return (
    <NavigationMenuPrimitive.Content asChild {...props}>
      <motion.div
        data-slot="navigation-menu-content"
        initial={{ opacity: 0, x: offset }}
        animate={{ opacity: 1, x: 0 }}
        transition={{
          x: { duration: duration.slow, ease: ease.emphasized },
          opacity: { duration: duration.base, ease: ease.smooth },
        }}
        className={cn("top-0 left-0 w-full p-2 md:absolute md:w-auto", className)}
      >
        {children}
      </motion.div>
    </NavigationMenuPrimitive.Content>
  );
}

/** The shared frame the panels open in. NavigationMenu renders it unless `viewport={false}`. */
function NavigationMenuViewport({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Viewport>) {
  return (
    <div className="absolute top-full left-0 flex w-full justify-center perspective-[2000px]">
      <NavigationMenuPrimitive.Viewport
        forceMount
        data-slot="navigation-menu-viewport"
        className={cn(
          "relative mt-2 h-(--radix-navigation-menu-viewport-height) w-full shrink-0 origin-top overflow-hidden rounded-xl border bg-surface text-surface-foreground shadow-lg md:w-(--radix-navigation-menu-viewport-width)",
          // The frame eases between panel sizes, and fades and tips back as the menu closes.
          "[transition:width_var(--duration-slow)_var(--ease-smooth),height_var(--duration-slow)_var(--ease-smooth),opacity_var(--duration-base)_var(--ease-smooth),scale_var(--duration-slow)_var(--ease-spring),rotate_var(--duration-base)_var(--ease-smooth),visibility_var(--duration-base)]",
          "data-[state=closed]:invisible data-[state=closed]:scale-95 data-[state=closed]:opacity-0 data-[state=closed]:rotate-x-[-8deg]",
          className,
        )}
        {...props}
      />
    </div>
  );
}

type NavigationMenuLinkProps = React.ComponentProps<typeof NavigationMenuPrimitive.Link>;

/** A link in a panel, or, with navigationMenuTriggerStyle, a plain link in the bar. */
function NavigationMenuLink({ className, ...props }: NavigationMenuLinkProps) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn(
        "flex flex-col gap-1 rounded-md p-3 text-sm outline-none",
        "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
        "data-active:bg-accent/60 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** A small arrow under the open trigger that slides to the next one. */
function NavigationMenuIndicator({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Indicator>) {
  return (
    <NavigationMenuPrimitive.Indicator
      data-slot="navigation-menu-indicator"
      className={cn(
        "top-full z-10 flex h-2 items-end justify-center overflow-hidden",
        "[transition:transform_var(--duration-slow)_var(--ease-smooth),width_var(--duration-slow)_var(--ease-smooth),opacity_var(--duration-base)]",
        "data-[state=hidden]:opacity-0",
        className,
      )}
      {...props}
    >
      <div className="relative top-[60%] size-2.5 rotate-45 rounded-tl-xs border-t border-l bg-surface" />
    </NavigationMenuPrimitive.Indicator>
  );
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  type NavigationMenuLinkProps,
  NavigationMenuList,
  type NavigationMenuProps,
  NavigationMenuTrigger,
  NavigationMenuViewport,
  navigationMenuTriggerStyle,
};
