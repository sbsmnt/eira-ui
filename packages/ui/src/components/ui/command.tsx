"use client";

import { LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A searchable list of commands: type to filter, move with the arrow keys, run with Enter.
 * Use it inline, or as a ⌘K palette with CommandDialog.
 *
 *   <CommandDialog open={open} onOpenChange={setOpen} shortcut="k">
 *     <CommandInput placeholder="Search…" />
 *     <CommandList>
 *       <CommandEmpty>No results.</CommandEmpty>
 *       <CommandGroup heading="Pages">
 *         <CommandItem onSelect={() => go("/settings")}>
 *           <SettingsIcon /> Settings <CommandShortcut>⌘,</CommandShortcut>
 *         </CommandItem>
 *       </CommandGroup>
 *     </CommandList>
 *   </CommandDialog>
 *
 * An item is matched on its text, or on `value` when given, plus any `keywords`. The list
 * grows and shrinks smoothly as results change, and a highlight slides to the active item.
 */

const normalise = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Every word typed has to appear somewhere in the item's text or keywords. */
const defaultFilter = (text: string, query: string) => {
  const haystack = normalise(text);
  return normalise(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
};

type CommandState = {
  query: string;
  setQuery: (query: string) => void;
  matches: (text: string) => boolean;
  /** The DOM id of the active item. */
  active: string | null;
  setActive: (id: string | null) => void;
  listId: string;
  count: number;
};

const CommandContext = React.createContext<CommandState | null>(null);

function useCommand(part: string) {
  const state = React.useContext(CommandContext);
  if (!state) throw new Error(`<${part}> must be inside <Command>.`);
  return state;
}

const itemSelector = '[data-slot="command-item"]';
const enabledSelector = `${itemSelector}:not([aria-disabled="true"])`;

type CommandProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  /** The search text, to control it. */
  search?: string;
  onSearchChange?: (search: string) => void;
  /** Decides whether an item matches. Gets the item's text and keywords, and the query. */
  filter?: (text: string, query: string) => boolean;
  /** Turn off filtering, e.g. when the items come from a server search already. */
  shouldFilter?: boolean;
  /** Wrap from the last item to the first with the arrow keys. */
  loop?: boolean;
};

function Command({
  search,
  onSearchChange,
  filter = defaultFilter,
  shouldFilter = true,
  loop = true,
  className,
  onKeyDown,
  children,
  ...props
}: CommandProps) {
  const [uncontrolledQuery, setUncontrolledQuery] = React.useState("");
  const query = search ?? uncontrolledQuery;
  const [active, setActive] = React.useState<string | null>(null);
  const [count, setCount] = React.useState(0);
  const listId = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const lastQuery = React.useRef<string | null>(null);

  const enabledItems = () =>
    Array.from(root.current?.querySelectorAll<HTMLElement>(enabledSelector) ?? []);

  // After every render, sync with the items actually shown: count them for CommandEmpty, and
  // move the highlight to the first match when the query changed or its item went away.
  React.useLayoutEffect(() => {
    const total = root.current?.querySelectorAll(itemSelector).length ?? 0;
    if (total !== count) setCount(total);
    const items = enabledItems();
    const stale = !items.some((item) => item.id === active);
    if (lastQuery.current !== query || stale) {
      lastQuery.current = query;
      const first = items[0]?.id ?? null;
      if (first !== active) setActive(first);
      if (first) document.getElementById(first)?.scrollIntoView({ block: "nearest" });
    }
  });

  function move(to: "next" | "previous" | "first" | "last") {
    const items = enabledItems();
    if (items.length === 0) return;
    const index = items.findIndex((item) => item.id === active);
    let next = 0;
    if (to === "last") next = items.length - 1;
    else if (to === "next") next = index + 1;
    else if (to === "previous") next = index === -1 ? items.length - 1 : index - 1;
    if (loop) next = (next + items.length) % items.length;
    else next = Math.min(Math.max(next, 0), items.length - 1);
    const item = items[next];
    if (!item) return;
    setActive(item.id);
    item.scrollIntoView({ block: "nearest" });
  }

  const state: CommandState = {
    query,
    setQuery: (next) => {
      if (search === undefined) setUncontrolledQuery(next);
      onSearchChange?.(next);
    },
    matches: (text) => !shouldFilter || !query.trim() || filter(text, query),
    active,
    setActive,
    listId,
    count,
  };

  return (
    <CommandContext.Provider value={state}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: arrow keys and Enter bubble up from the input */}
      <div
        ref={root}
        data-slot="command"
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.nativeEvent.isComposing) return;
          const keys: Record<string, Parameters<typeof move>[0]> = {
            ArrowDown: "next",
            ArrowUp: "previous",
            Home: "first",
            End: "last",
          };
          const to = keys[event.key];
          if (to) {
            event.preventDefault();
            move(to);
          } else if (event.key === "Enter" && active) {
            event.preventDefault();
            document.getElementById(active)?.click();
          }
        }}
        className={cn(
          "flex w-full flex-col overflow-hidden rounded-lg bg-surface text-surface-foreground",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </CommandContext.Provider>
  );
}

function CommandInput({
  className,
  wrapperClassName,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "type"> & {
  /** Classes for the row around the input. */
  wrapperClassName?: string;
}) {
  const { query, setQuery, active, listId } = useCommand("CommandInput");
  return (
    <div
      data-slot="command-input-wrapper"
      className={cn("flex items-center gap-2 border-b px-3", wrapperClassName)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0 text-muted-foreground"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        data-slot="command-input"
        type="text"
        role="combobox"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-autocomplete="list"
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={active ?? undefined}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className={cn(
          "h-11 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
    </div>
  );
}

/** The scrolling list. Its height eases to fit the results, up to `max-h-80`. */
function CommandList({ className, children, ...props }: React.ComponentProps<"div">) {
  const { listId } = useCommand("CommandList");
  const list = React.useRef<HTMLDivElement>(null);
  const inner = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number>();
  const layoutId = React.useId();

  React.useLayoutEffect(() => {
    const node = inner.current;
    if (!node) return;
    const measure = () => setHeight(node.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={list}
      id={listId}
      role="listbox"
      data-slot="command-list"
      style={{ height }}
      className={cn(
        "max-h-80 scroll-py-1 overflow-x-hidden overflow-y-auto overscroll-contain",
        "transition-[height] duration-(--duration-base) ease-(--ease-smooth)",
        className,
      )}
      {...props}
    >
      <div ref={inner} className="p-1">
        <LayoutGroup id={layoutId}>{children}</LayoutGroup>
      </div>
    </div>
  );
}

/** Shown when no item matches. */
function CommandEmpty({ className, ...props }: React.ComponentProps<"div">) {
  const { count } = useCommand("CommandEmpty");
  if (count > 0) return null;
  return (
    <div
      data-slot="command-empty"
      role="presentation"
      className={cn(
        "py-6 text-center text-sm text-muted-foreground",
        "transition-[opacity,translate] duration-(--duration-base) ease-(--ease-smooth) starting:translate-y-1 starting:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

/** A titled set of items. It hides itself when none of its items match. */
function CommandGroup({
  heading,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { heading?: React.ReactNode }) {
  const headingId = React.useId();
  return (
    // A listbox may only hold options and groups, so this can't be a <fieldset>.
    // biome-ignore lint/a11y/useSemanticElements: see above
    <div
      role="group"
      data-slot="command-group"
      aria-labelledby={heading ? headingId : undefined}
      className={cn("not-has-[[data-slot=command-item]]:hidden", className)}
      {...props}
    >
      {heading && (
        <div
          id={headingId}
          aria-hidden="true"
          className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground"
        >
          {heading}
        </div>
      )}
      {children}
    </div>
  );
}

/** A line between groups. Hidden while searching, when groups come and go. */
function CommandSeparator({ className, ...props }: React.ComponentProps<"div">) {
  const { query } = useCommand("CommandSeparator");
  if (query.trim()) return null;
  return (
    <div
      aria-hidden="true"
      data-slot="command-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

/** A shortcut shown at the end of an item. It's a hint only: wire up the keys yourself. */
function CommandShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="command-shortcut"
      className={cn("ml-auto pl-4 text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    />
  );
}

/** The plain text inside an item, leaving out icons and shortcuts. */
function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.type !== CommandShortcut)
    return textOf(node.props.children);
  return "";
}

type CommandItemProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  /** What the item is matched on and passed to `onSelect`. Defaults to its text. */
  value?: string;
  /** More words that should find this item, e.g. synonyms. */
  keywords?: string[];
  /** Runs on click or Enter, with the item's value. */
  onSelect?: (value: string) => void;
  disabled?: boolean;
};

function CommandItem({
  value: valueProp,
  keywords = [],
  onSelect,
  disabled,
  className,
  children,
  onPointerMove,
  onClick,
  ...props
}: CommandItemProps) {
  const { matches, active, setActive } = useCommand("CommandItem");
  const id = React.useId();
  const value = (valueProp ?? textOf(children)).replace(/\s+/g, " ").trim();
  if (!matches([value, ...keywords].join(" "))) return null;
  const isActive = active === id;

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the input handles the keyboard for the whole list
    <div
      id={id}
      role="option"
      tabIndex={-1}
      data-slot="command-item"
      data-value={value}
      data-active={isActive || undefined}
      aria-selected={isActive}
      aria-disabled={disabled || undefined}
      // Focus stays in the input, which points here with aria-activedescendant.
      onMouseDown={(event) => event.preventDefault()}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (!disabled && !isActive) setActive(id);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!disabled) onSelect?.(value);
      }}
      className={cn(
        "relative flex cursor-default items-center rounded-md px-2 py-2 text-sm outline-none select-none",
        "aria-disabled:pointer-events-none aria-disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    >
      {isActive && (
        <motion.span
          layoutId="command-highlight"
          aria-hidden="true"
          transition={spring.snappy}
          className="absolute inset-0 rounded-md bg-accent"
        />
      )}
      <span className="relative flex min-w-0 flex-1 items-center gap-2">{children}</span>
    </div>
  );
}

type CommandDialogProps = Omit<React.ComponentProps<typeof Dialog>, "children"> & {
  /** Toggle the palette with ⌘ or Ctrl and this key, e.g. "k". */
  shortcut?: string;
  /** Read out by screen readers when the palette opens. */
  title?: string;
  description?: string;
  /** Props for the Command inside, e.g. `filter`. */
  commandProps?: CommandProps;
  className?: string;
  children?: React.ReactNode;
};

/** The command list in a dialog: a ⌘K palette. Starts fresh, with an empty search, each time. */
function CommandDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  shortcut,
  title = "Command palette",
  description = "Search for a command to run.",
  commandProps,
  className,
  children,
  ...props
}: CommandDialogProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  };
  const toggle = React.useEffectEvent(() => setOpen(!open));

  React.useEffect(() => {
    if (!shortcut) return;
    const key = shortcut.toLowerCase();
    const onKeyDown = (event: KeyboardEvent) => {
      // Something on the page, such as an editor's own ⌘K, already took this key press.
      if (event.defaultPrevented) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === key) {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcut]);

  return (
    <Dialog open={open} onOpenChange={setOpen} {...props}>
      <DialogContent showCloseButton={false} className={cn("gap-0 overflow-hidden p-0", className)}>
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{description}</DialogDescription>
        <Command {...commandProps}>{children}</Command>
      </DialogContent>
    </Dialog>
  );
}

export {
  Command,
  CommandDialog,
  type CommandDialogProps,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  type CommandItemProps,
  CommandList,
  type CommandProps,
  CommandSeparator,
  CommandShortcut,
};
