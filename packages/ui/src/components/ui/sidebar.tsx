"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A navigation sidebar built from small parts:
 *
 *   <Sidebar>
 *     <SidebarHeader>…</SidebarHeader>
 *     <SidebarContent aria-label="Main">
 *       <SidebarGroup>
 *         <SidebarGroupLabel>Workspace</SidebarGroupLabel>
 *         <SidebarMenu>
 *           <SidebarMenuItem>
 *             <SidebarMenuButton asChild isActive>
 *               <a href="/inbox"><InboxIcon /> Inbox <SidebarMenuBadge>3</SidebarMenuBadge></a>
 *             </SidebarMenuButton>
 *           </SidebarMenuItem>
 *         </SidebarMenu>
 *       </SidebarGroup>
 *     </SidebarContent>
 *     <SidebarFooter>…</SidebarFooter>
 *   </Sidebar>
 *
 * The active item's highlight slides between items with a spring. Groups can collapse.
 * Make it sticky or fixed with className; on small screens, hide it or put it in a drawer.
 *
 * To let people collapse the whole sidebar, wrap it and a SidebarTrigger in a provider:
 *
 *   <SidebarProvider>
 *     <Sidebar collapsible="icon">…</Sidebar>
 *     <main><SidebarTrigger /> …</main>
 *   </SidebarProvider>
 *
 * "icon" shrinks it to a rail of icons; "offcanvas" slides it away completely.
 * Cmd/Ctrl+B toggles it too.
 */

type SidebarContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  /** Id of the sidebar element, for the trigger's aria-controls. */
  sidebarId: string;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

/** Open state and controls of the surrounding SidebarProvider, or null outside one. */
function useSidebar() {
  return React.useContext(SidebarContext);
}

type SidebarProviderProps = {
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Letter that toggles the sidebar with Cmd (macOS) or Ctrl. Pass false to turn it off. */
  keyboardShortcut?: string | false;
  children: React.ReactNode;
};

function isEditable(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

function SidebarProvider({
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  keyboardShortcut = "b",
  children,
}: SidebarProviderProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  const sidebarId = `sidebar-${React.useId()}`;

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  const toggle = React.useCallback(() => setOpen(!open), [open, setOpen]);

  React.useEffect(() => {
    if (!keyboardShortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === keyboardShortcut.toLowerCase() &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        !isEditable(event.target)
      ) {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keyboardShortcut, toggle]);

  const value = React.useMemo(
    () => ({ open, setOpen, toggle, sidebarId }),
    [open, setOpen, toggle, sidebarId],
  );
  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

type Collapsible = "icon" | "offcanvas" | "none";

/** Per-sidebar state for the parts inside it. */
const SidebarStateContext = React.createContext<{ iconCollapsed: boolean }>({
  iconCollapsed: false,
});

// The outer <aside> animates its width; the inner column keeps the full width, so content
// doesn't reflow while it slides off-canvas. `isolate` keeps the sliding highlight (z-index -10)
// above the sidebar's background but below every item, even while it passes over other rows.
const sidebarVariants = cva(
  [
    "group/sidebar isolate h-full w-(--sidebar-width) shrink-0 overflow-hidden text-sm",
    "transition-[width,border-color,box-shadow] duration-(--duration-slow) ease-(--ease-emphasized)",
    "data-[collapsible=icon]:w-(--sidebar-width-icon)",
    "data-[collapsible=offcanvas]:w-0 data-[collapsible=offcanvas]:border-transparent data-[collapsible=offcanvas]:shadow-none",
  ],
  {
    variants: {
      variant: {
        /** No chrome: sits directly on the page background. */
        plain: "",
        /** A raised panel with border and shadow. */
        panel: "rounded-xl border bg-surface text-surface-foreground shadow-sm",
      },
    },
    defaultVariants: { variant: "plain" },
  },
);

type SidebarProps = React.ComponentProps<"aside"> &
  VariantProps<typeof sidebarVariants> & {
    /** CSS width when expanded. Defaults to 16rem. */
    width?: string;
    /** CSS width of the icon rail when collapsed with collapsible="icon". Defaults to 3.5rem. */
    iconWidth?: string;
    /**
     * How it collapses inside a SidebarProvider: "icon" shrinks to an icon rail,
     * "offcanvas" hides it completely, "none" keeps it open. Defaults to "offcanvas".
     */
    collapsible?: Collapsible;
  };

function Sidebar({
  className,
  variant,
  width = "16rem",
  iconWidth = "3.5rem",
  collapsible = "offcanvas",
  style,
  children,
  ...props
}: SidebarProps) {
  const layoutId = React.useId();
  const context = useSidebar();
  const collapsed = context !== null && !context.open && collapsible !== "none";
  const mode = collapsed ? collapsible : undefined;

  const state = React.useMemo(() => ({ iconCollapsed: mode === "icon" }), [mode]);

  return (
    <aside
      id={context?.sidebarId}
      data-slot="sidebar"
      data-variant={variant ?? "plain"}
      data-state={collapsed ? "collapsed" : "expanded"}
      data-collapsible={mode}
      className={cn(sidebarVariants({ variant }), className)}
      style={
        {
          "--sidebar-width": width,
          "--sidebar-width-icon": iconWidth,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      <div
        data-slot="sidebar-inner"
        // Off-canvas content is out of sight, so keep it out of the tab order and away from
        // screen readers too.
        inert={mode === "offcanvas" || undefined}
        className={cn(
          "flex h-full w-(--sidebar-width) flex-col",
          "transition-[width,opacity] duration-(--duration-slow) ease-(--ease-emphasized)",
          "group-data-[collapsible=icon]/sidebar:w-(--sidebar-width-icon)",
          "group-data-[collapsible=offcanvas]/sidebar:opacity-0",
        )}
      >
        <SidebarStateContext.Provider value={state}>
          {/* Scopes the sliding highlight to this sidebar. Moving along the rail, the next
              item's tooltip shows at once. */}
          <TooltipProvider delayDuration={200}>
            <LayoutGroup id={layoutId}>{children}</LayoutGroup>
          </TooltipProvider>
        </SidebarStateContext.Provider>
      </div>
    </aside>
  );
}

/** Button that collapses and expands the sidebar of the surrounding SidebarProvider. */
function SidebarTrigger({
  className,
  onClick,
  children,
  ...props
}: React.ComponentProps<typeof Button>) {
  const context = useSidebar();
  const open = context?.open ?? true;
  return (
    <Button
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon"
      aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
      aria-expanded={open}
      aria-controls={context?.sidebarId}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) context?.toggle();
      }}
      className={cn("size-8", className)}
      {...props}
    >
      {children ?? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M9 3v18" />
          <path
            d={open ? "m16 15-3-3 3-3" : "m14 9 3 3-3 3"}
            className="transition-opacity duration-(--duration-fast)"
          />
        </svg>
      )}
    </Button>
  );
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn("flex flex-col gap-2 p-3 group-data-[collapsible=icon]/sidebar:p-2", className)}
      {...props}
    />
  );
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn(
        "mt-auto flex flex-col gap-2 border-t p-3 group-data-[collapsible=icon]/sidebar:p-2",
        className,
      )}
      {...props}
    />
  );
}

/** The scrollable middle of the sidebar, rendered as a `<nav>` landmark. Give it an aria-label. */
/**
 * The scrolling middle of the sidebar. It scrolls in a ScrollArea, whose slim scrollbar sits
 * over the items instead of taking width from them, which matters on the narrow icon rail.
 */
function SidebarContent({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <ScrollArea
      data-slot="sidebar-scroll"
      className="min-h-0 flex-1"
      // Radix sizes its content wrapper as a table, which can grow past the rail's width.
      viewportClassName="[&>div]:!block"
    >
      <nav
        data-slot="sidebar-content"
        className={cn(
          "flex flex-col gap-4 overflow-x-hidden p-3 group-data-[collapsible=icon]/sidebar:p-2",
          className,
        )}
        {...props}
      />
    </ScrollArea>
  );
}

type GroupContextValue = { open: boolean; toggle: () => void; contentId: string } | null;
const GroupContext = React.createContext<GroupContextValue>(null);

type SidebarGroupProps = React.ComponentProps<"div"> & {
  /** Lets the label toggle the group open and closed. */
  collapsible?: boolean;
  /** Initial state when collapsible. */
  defaultOpen?: boolean;
};

function SidebarGroup({
  className,
  collapsible = false,
  defaultOpen = true,
  ...props
}: SidebarGroupProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const contentId = React.useId();
  const value = React.useMemo(
    () => (collapsible ? { open, toggle: () => setOpen((o) => !o), contentId } : null),
    [collapsible, open, contentId],
  );
  return (
    <GroupContext.Provider value={value}>
      <div
        data-slot="sidebar-group"
        data-state={collapsible ? (open ? "open" : "closed") : undefined}
        className={cn("flex flex-col gap-1", className)}
        {...props}
      />
    </GroupContext.Provider>
  );
}

const groupLabelClass = cn(
  "flex h-7 items-center gap-2 overflow-hidden px-2 text-xs font-semibold tracking-wide whitespace-nowrap text-muted-foreground uppercase",
  "transition-[margin,opacity,color] duration-(--duration-base) ease-(--ease-emphasized)",
  // On the icon rail the label folds away; the items stay.
  "group-data-[collapsible=icon]/sidebar:pointer-events-none group-data-[collapsible=icon]/sidebar:-mt-8 group-data-[collapsible=icon]/sidebar:opacity-0",
);

/** The group heading. In a collapsible group it becomes the toggle button. */
function SidebarGroupLabel({ className, children, ...props }: React.ComponentProps<"div">) {
  const group = React.useContext(GroupContext);

  if (!group) {
    return (
      <div data-slot="sidebar-group-label" className={cn(groupLabelClass, className)} {...props}>
        {children}
      </div>
    );
  }

  return (
    <button
      type="button"
      data-slot="sidebar-group-label"
      aria-expanded={group.open}
      aria-controls={group.contentId}
      onClick={group.toggle}
      className={cn(
        groupLabelClass,
        "w-full cursor-pointer rounded-md hover:text-foreground",
        "outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {children}
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        className={cn(
          "ml-auto size-3.5 transition-transform duration-(--duration-base) ease-(--ease-spring)",
          group.open && "rotate-90",
        )}
      >
        <path d="m6 4 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/** Wraps a SidebarMenu; in a collapsible group, animates it open and closed. */
function SidebarGroupContent({ className, children, ...props }: React.ComponentProps<"div">) {
  const group = React.useContext(GroupContext);

  if (!group) {
    return (
      <div data-slot="sidebar-group-content" className={className} {...props}>
        {children}
      </div>
    );
  }

  return (
    <AnimatePresence initial={false}>
      {group.open && (
        <motion.div
          id={group.contentId}
          data-slot="sidebar-group-content"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={spring.smooth}
          className={cn("overflow-hidden", className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul data-slot="sidebar-menu" className={cn("flex flex-col gap-0.5", className)} {...props} />
  );
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="sidebar-menu-item" className={cn("relative", className)} {...props} />;
}

const menuButtonVariants = cva(
  [
    "relative flex w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-md text-left whitespace-nowrap text-muted-foreground",
    // On the icon rail, a square button that clips its label (still read by screen readers).
    // 40px, a comfortable target, with the icon centred in it.
    // The wide gap pushes the label fully past the clipped edge.
    "group-data-[collapsible=icon]/sidebar:size-10 group-data-[collapsible=icon]/sidebar:gap-6 group-data-[collapsible=icon]/sidebar:p-[0.6875rem]",
    "[transition:color_var(--duration-fast)_var(--ease-smooth),background-color_var(--duration-fast)_var(--ease-smooth),transform_var(--duration-slow)_var(--ease-spring)]",
    "hover:bg-accent/60 hover:text-foreground active:scale-[0.98] active:[transition-duration:var(--duration-instant)]",
    "data-active:font-medium data-active:text-foreground data-active:hover:bg-transparent",
    "outline-none focus-visible:ring-2 focus-visible:ring-ring",
    "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "[&_svg]:shrink-0",
  ],
  {
    variants: {
      size: {
        sm: "h-7 px-2 text-[0.8125rem] [&_svg]:size-4",
        md: "h-8 px-2 [&_svg]:size-[1.125rem]",
        lg: "h-10 px-2.5 [&_svg]:size-5",
      },
    },
    defaultVariants: { size: "md" },
  },
);

type SidebarMenuButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof menuButtonVariants> & {
    /** Render the child (usually a link) instead of a `<button>`. */
    asChild?: boolean;
    /** Highlights the item and sets aria-current. */
    isActive?: boolean;
    /** aria-current value while active: "page" for routes, "location" for in-page sections. */
    current?: "page" | "location" | "true";
    /** The item's name, shown in a tooltip beside it while the sidebar is collapsed to icons. */
    tooltip?: string;
  };

function SidebarMenuButton({
  className,
  size,
  asChild = false,
  isActive = false,
  current = "page",
  tooltip,
  type,
  ...props
}: SidebarMenuButtonProps) {
  const Comp = asChild ? Slot : "button";
  const { iconCollapsed } = React.useContext(SidebarStateContext);
  const button = (
    <Comp
      data-slot="sidebar-menu-button"
      data-active={isActive || undefined}
      aria-current={isActive ? current : undefined}
      type={asChild ? undefined : (type ?? "button")}
      className={cn(menuButtonVariants({ size }), className)}
      {...props}
    />
  );
  return (
    <>
      {isActive && (
        <motion.span
          layoutId="sidebar-active-indicator"
          aria-hidden="true"
          data-slot="sidebar-menu-indicator"
          transition={spring.snappy}
          className="pointer-events-none absolute inset-0 -z-10 rounded-md bg-accent"
        >
          <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" />
        </motion.span>
      )}
      {tooltip ? (
        // Always wrapped, so collapsing doesn't remount the button and lose focus; while the
        // label is showing, the tooltip stays shut.
        <Tooltip open={iconCollapsed ? undefined : false}>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent side="right" sideOffset={10}>
            {tooltip}
          </TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
    </>
  );
}

/** A small count or label at the end of a menu button. Place it inside the button. */
function SidebarMenuBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="sidebar-menu-badge"
      className={cn(
        "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-xs font-medium text-primary tabular-nums",
        "group-data-[collapsible=icon]/sidebar:hidden",
        className,
      )}
      {...props}
    />
  );
}

/** A nested menu under an item, drawn with a guide line. */
function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      className={cn(
        "mt-0.5 ml-4 flex flex-col gap-0.5 border-l pl-2 group-data-[collapsible=icon]/sidebar:hidden",
        className,
      )}
      {...props}
    />
  );
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  type SidebarMenuButtonProps,
  SidebarMenuItem,
  SidebarMenuSub,
  type SidebarProps,
  SidebarProvider,
  type SidebarProviderProps,
  SidebarTrigger,
  useSidebar,
};
