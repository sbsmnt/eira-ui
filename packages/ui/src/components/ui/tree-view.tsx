"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Nested items that open and close in place: a file explorer, a category picker, a settings
 * outline.
 *
 *   <TreeView
 *     label="Files"
 *     items={[{ id: "src", label: "src", children: [{ id: "app", label: "app.tsx" }] }]}
 *     onSelectedChange={setSelected}
 *   />
 *
 * Branches fold open to their natural height and the chevron turns with them. It follows the
 * ARIA tree pattern: one tab stop, arrow keys to move, Right and Left to open and close, Home
 * and End, `*` to open every sibling, and typing a letter jumps to the next item that starts
 * with it. With `checkable`, every item gets a checkbox; checking a branch checks everything
 * inside it, and a branch with only some checked shows a dash.
 */

type TreeNode = {
  id: string;
  label: React.ReactNode;
  /** Plain text for typeahead and screen readers, when the label isn't a string. */
  textValue?: string;
  /** Shown before the label. Pass a pair to swap it as the branch opens: [closed, open]. */
  icon?: React.ReactNode | [React.ReactNode, React.ReactNode];
  /** Shown after the label, such as a count or a badge. */
  meta?: React.ReactNode;
  children?: TreeNode[];
  disabled?: boolean;
};

type CheckState = boolean | "indeterminate";

type TreeViewProps = Omit<
  React.ComponentProps<"ul">,
  "onSelect" | "children" | "defaultChecked" | "checked"
> & {
  items: TreeNode[];
  /** Names the tree for screen readers. */
  label: string;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[]) => void;
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (id: string, node: TreeNode) => void;
  /** Adds a checkbox to every item. */
  checkable?: boolean;
  /** Checked leaves. Branches work out their own state from what's inside them. */
  checked?: string[];
  defaultChecked?: string[];
  onCheckedChange?: (checked: string[]) => void;
  /** Draws a faint line down each open branch. Default true. */
  guides?: boolean;
};

type Visible = { node: TreeNode; level: number; parent: string | null };

function useControlled<T>(value: T | undefined, initial: T, onChange?: (next: T) => void) {
  const [uncontrolled, setUncontrolled] = React.useState(initial);
  const current = value === undefined ? uncontrolled : value;
  const set = React.useCallback(
    (next: T) => {
      if (value === undefined) setUncontrolled(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

function textOf(node: TreeNode) {
  return (node.textValue ?? (typeof node.label === "string" ? node.label : "")).toLowerCase();
}

/** Every enabled leaf under a node, or the node itself when it's a leaf. */
function leavesOf(node: TreeNode): string[] {
  if (!node.children?.length) return node.disabled ? [] : [node.id];
  return node.children.flatMap(leavesOf);
}

function checkStateOf(node: TreeNode, checked: Set<string>): CheckState {
  const leaves = leavesOf(node);
  if (leaves.length === 0) return checked.has(node.id);
  const count = leaves.filter((id) => checked.has(id)).length;
  return count === 0 ? false : count === leaves.length ? true : "indeterminate";
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(
        "size-3.5 shrink-0 [transition:rotate_var(--duration-slow)_var(--ease-spring)]",
        open && "rotate-90",
      )}
    >
      <path d="m6 4 4 4-4 4" />
    </svg>
  );
}

function TreeView({
  items,
  label,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  checkable = false,
  checked: checkedProp,
  defaultChecked = [],
  onCheckedChange,
  guides = true,
  className,
  ...props
}: TreeViewProps) {
  const [expandedList, setExpandedList] = useControlled(
    expandedProp,
    defaultExpanded,
    onExpandedChange,
  );
  const [selected, setSelected] = useControlled<string | null>(selectedProp, defaultSelected);
  const [checkedList, setCheckedList] = useControlled(checkedProp, defaultChecked, onCheckedChange);
  const expanded = React.useMemo(() => new Set(expandedList), [expandedList]);
  const checked = React.useMemo(() => new Set(checkedList), [checkedList]);

  // The items the keyboard can reach, in order: everything not inside a closed branch.
  const visible = React.useMemo(() => {
    const out: Visible[] = [];
    const walk = (nodes: TreeNode[], level: number, parent: string | null) => {
      for (const node of nodes) {
        out.push({ node, level, parent });
        if (node.children?.length && expanded.has(node.id)) walk(node.children, level + 1, node.id);
      }
    };
    walk(items, 1, null);
    return out;
  }, [items, expanded]);

  const [focused, setFocused] = React.useState<string | null>(null);
  // The one tab stop: the focused item, else the selected one, else the first.
  const tabStop =
    (focused && visible.some((v) => v.node.id === focused) && focused) ||
    (selected && visible.some((v) => v.node.id === selected) && selected) ||
    visible[0]?.node.id;
  const refs = React.useRef(new Map<string, HTMLElement>());
  const typeahead = React.useRef({ text: "", at: 0 });

  const focus = (id: string) => {
    setFocused(id);
    refs.current.get(id)?.focus();
  };
  const toggle = (id: string, open = !expanded.has(id)) => {
    if (open === expanded.has(id)) return;
    setExpandedList(open ? [...expandedList, id] : expandedList.filter((other) => other !== id));
  };
  const select = (node: TreeNode) => {
    if (node.disabled) return;
    setSelected(node.id);
    onSelectedChange?.(node.id, node);
  };
  const check = (node: TreeNode) => {
    if (node.disabled) return;
    const leaves = leavesOf(node);
    const on = checkStateOf(node, checked) !== true;
    const next = new Set(checked);
    for (const id of leaves) {
      if (on) next.add(id);
      else next.delete(id);
    }
    setCheckedList([...next]);
  };

  const onKeyDown = (event: React.KeyboardEvent, entry: Visible) => {
    const { node } = entry;
    const index = visible.findIndex((v) => v.node.id === node.id);
    const branch = Boolean(node.children?.length);
    const open = expanded.has(node.id);
    const move = (to: number) => {
      const target = visible[Math.max(0, Math.min(visible.length - 1, to))];
      if (target) focus(target.node.id);
    };
    switch (event.key) {
      case "ArrowDown":
        move(index + 1);
        break;
      case "ArrowUp":
        move(index - 1);
        break;
      case "Home":
        move(0);
        break;
      case "End":
        move(visible.length - 1);
        break;
      case "ArrowRight":
        if (!branch) return;
        if (!open) toggle(node.id, true);
        else move(index + 1);
        break;
      case "ArrowLeft":
        if (branch && open) toggle(node.id, false);
        else if (entry.parent) focus(entry.parent);
        else return;
        break;
      case "Enter":
        select(node);
        if (branch && !checkable) toggle(node.id);
        break;
      case " ":
        if (checkable) check(node);
        else select(node);
        break;
      case "*": {
        const siblings = visible
          .filter((v) => v.parent === entry.parent && v.node.children?.length)
          .map((v) => v.node.id);
        setExpandedList([...new Set([...expandedList, ...siblings])]);
        break;
      }
      default: {
        if (event.key.length !== 1 || event.metaKey || event.ctrlKey || event.altKey) return;
        // Typing a letter or two jumps to the next item that starts with them.
        const now = Date.now();
        const state = typeahead.current;
        state.text =
          now - state.at > 600 ? event.key.toLowerCase() : state.text + event.key.toLowerCase();
        state.at = now;
        const ordered = [...visible.slice(index + 1), ...visible.slice(0, index + 1)];
        const match =
          ordered.find((v) => textOf(v.node).startsWith(state.text)) ??
          ordered.find((v) => textOf(v.node).startsWith(state.text[0] ?? ""));
        if (match) focus(match.node.id);
        else return;
      }
    }
    event.preventDefault();
    event.stopPropagation();
  };

  const renderLevel = (nodes: TreeNode[], level: number, parent: string | null) =>
    nodes.map((node, position) => (
      <TreeItem
        key={node.id}
        entry={{ node, level, parent }}
        position={position + 1}
        setSize={nodes.length}
        open={expanded.has(node.id)}
        selected={selected === node.id}
        tabbable={tabStop === node.id}
        checkState={checkable ? checkStateOf(node, checked) : undefined}
        guides={guides}
        itemRef={(element) => {
          if (element) refs.current.set(node.id, element);
          else refs.current.delete(node.id);
        }}
        onFocus={() => setFocused(node.id)}
        onKeyDown={onKeyDown}
        onActivate={() => {
          setFocused(node.id);
          select(node);
          if (node.children?.length) toggle(node.id);
        }}
        onToggle={() => toggle(node.id)}
        onCheck={() => check(node)}
      >
        {node.children?.length ? renderLevel(node.children, level + 1, node.id) : null}
      </TreeItem>
    ));

  return (
    <ul
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA tree pattern
      role="tree"
      aria-label={label}
      aria-multiselectable={checkable || undefined}
      data-slot="tree-view"
      className={cn("grid text-sm", className)}
      {...props}
    >
      {renderLevel(items, 1, null)}
    </ul>
  );
}

function TreeItem({
  entry,
  position,
  setSize,
  open,
  selected,
  tabbable,
  checkState,
  guides,
  itemRef,
  onFocus,
  onKeyDown,
  onActivate,
  onToggle,
  onCheck,
  children,
}: {
  entry: Visible;
  position: number;
  setSize: number;
  open: boolean;
  selected: boolean;
  tabbable: boolean;
  checkState: CheckState | undefined;
  guides: boolean;
  itemRef: (element: HTMLElement | null) => void;
  onFocus: () => void;
  onKeyDown: (event: React.KeyboardEvent, entry: Visible) => void;
  onActivate: () => void;
  onToggle: () => void;
  onCheck: () => void;
  children: React.ReactNode;
}) {
  const { node, level } = entry;
  const reduced = useReducedMotionConfig();
  const branch = Boolean(node.children?.length);
  const icon = Array.isArray(node.icon) ? node.icon[open ? 1 : 0] : node.icon;
  const checkable = checkState !== undefined;
  // Each level steps in by the width of a chevron, so labels line up under their parent's.
  const indent = { paddingInlineStart: `calc(${level - 1} * 1.25rem + 0.375rem)` };

  return (
    <li
      ref={itemRef}
      role="treeitem"
      aria-level={level}
      aria-setsize={setSize}
      aria-posinset={position}
      aria-expanded={branch ? open : undefined}
      aria-selected={checkable ? undefined : selected}
      aria-checked={checkable ? (checkState === "indeterminate" ? "mixed" : checkState) : undefined}
      aria-disabled={node.disabled || undefined}
      tabIndex={tabbable ? 0 : -1}
      data-slot="tree-item"
      onFocus={(event) => {
        if (event.target === event.currentTarget) onFocus();
      }}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget) onKeyDown(event, entry);
      }}
      // The ring goes on this item's own row, not around its open branch.
      className="outline-none [&:focus-visible>div]:ring-2 [&:focus-visible>div]:ring-ring [&:focus-visible>div]:ring-inset"
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the treeitem above takes the keyboard */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the treeitem above takes the keyboard */}
      <div
        onClick={() => {
          if (!node.disabled) onActivate();
        }}
        style={indent}
        className={cn(
          "relative flex h-8 cursor-pointer items-center gap-1.5 rounded-md pr-2 select-none",
          "transition-colors duration-(--duration-fast)",
          "hover:bg-foreground/5",
          selected && !checkable && "bg-primary/10 text-foreground hover:bg-primary/15",
          !selected && "text-foreground/85",
          node.disabled && "cursor-not-allowed opacity-50 hover:bg-transparent",
        )}
      >
        {selected && !checkable && (
          <motion.span
            aria-hidden="true"
            layoutId="tree-selected"
            layout={!reduced}
            transition={{ type: "spring", stiffness: 520, damping: 38 }}
            className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary"
          />
        )}
        {branch ? (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={(event) => {
              event.stopPropagation();
              onToggle();
            }}
            className="grid size-5 shrink-0 cursor-pointer place-items-center rounded text-muted-foreground hover:text-foreground"
          >
            <Chevron open={open} />
          </button>
        ) : (
          <span aria-hidden="true" className="size-5 shrink-0" />
        )}
        {checkable && (
          // biome-ignore lint/a11y/noStaticElementInteractions: only stops the row's click
          // biome-ignore lint/a11y/useKeyWithClickEvents: the treeitem takes the keyboard
          <span className="flex" onClick={(event) => event.stopPropagation()}>
            <Checkbox
              tabIndex={-1}
              aria-hidden="true"
              checked={checkState}
              disabled={node.disabled}
              onCheckedChange={onCheck}
            />
          </span>
        )}
        {icon && (
          <span
            aria-hidden="true"
            className={cn(
              "flex shrink-0 text-muted-foreground [&_svg]:size-4",
              selected && !checkable && "text-primary",
            )}
          >
            {icon}
          </span>
        )}
        <span className={cn("min-w-0 flex-1 truncate", selected && !checkable && "font-medium")}>
          {node.label}
        </span>
        {node.meta && (
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{node.meta}</span>
        )}
      </div>
      <AnimatePresence initial={false}>
        {branch && open && (
          <motion.ul
            role="group"
            key="group"
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{
              height: { duration: duration.slow, ease: ease.smooth },
              opacity: { duration: duration.base, ease: ease.smooth },
            }}
            className="relative grid overflow-hidden"
          >
            {guides && (
              <span
                aria-hidden="true"
                style={{ insetInlineStart: `calc(${level - 1} * 1.25rem + 0.375rem + 0.625rem)` }}
                className="pointer-events-none absolute inset-y-1 w-px bg-border"
              />
            )}
            {children}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

export { type CheckState, type TreeNode, TreeView, type TreeViewProps };
