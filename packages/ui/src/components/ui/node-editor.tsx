"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A canvas of boxes joined by lines, for automations, pipelines and anything that flows from one
 * step to the next.
 *
 *   <NodeEditor
 *     defaultNodes={[
 *       { id: "form", title: "Form sent", x: 0, y: 0, outputs: [{ id: "out", label: "Answers" }] },
 *       { id: "mail", title: "Send email", x: 300, y: 40, inputs: [{ id: "in", label: "To" }] },
 *     ]}
 *     defaultEdges={[
 *       { id: "e1", source: "form", sourcePort: "out", target: "mail", targetPort: "in" },
 *     ]}
 *   />
 *
 * Drag a node to move it, and from one port to another to join them. Drag the background to
 * look around, pinch or ⌘ scroll to zoom, and Shift drag to select several. Anything inside a
 * node that can be pressed or typed in still works: put it there with `renderNode`.
 *
 * On a keyboard, Tab goes from node to node and the arrows move them. Press Enter on a port,
 * then on another one, to join the two. Delete removes what's selected.
 *
 * By default an input takes one line and lines can't go round in a circle. Change that with
 * `multiple` on a port and `loops`, or decide for yourself with `canConnect`.
 */

type NodePort = {
  id: string;
  label: string;
  /** Any CSS colour, for the port and the lines from it. */
  color?: string;
  /** Lets an input take more than one line. Outputs always do. */
  multiple?: boolean;
};

type EditorNode = {
  id: string;
  title: string;
  x: number;
  y: number;
  /** In pixels. Default 200. */
  width?: number;
  icon?: React.ReactNode;
  inputs?: NodePort[];
  outputs?: NodePort[];
  /** Shown in the corner, for a flow that's running. */
  status?: "running" | "done" | "failed";
};

type EditorEdge = {
  id: string;
  /** The id of the node it starts from, and of one of its outputs. */
  source: string;
  sourcePort: string;
  /** The id of the node it goes to, and of one of its inputs. */
  target: string;
  targetPort: string;
  /** Makes dashes run along it, as if something were passing through. */
  flowing?: boolean;
};

type Viewport = { x: number; y: number; zoom: number };
type Place = { x: number; y: number };
type End = { node: string; port: string; side: "input" | "output" };

const WIDTH = 200;
const HEADER = 40;
const PORT = 28;
const PAD = 6;
const NEAR = 28;

/** A node's height without what `renderNode` adds, which comes below the ports. */
const heightOf = ({ inputs = [], outputs = [] }: EditorNode) =>
  HEADER + Math.max(inputs.length, outputs.length) * PORT + PAD * 2;

/** Where a port sits on the canvas. Worked out rather than measured, so it's right at once. */
function portPlace(node: EditorNode, port: string, side: End["side"]): Place | null {
  const index = (side === "input" ? node.inputs : node.outputs)?.findIndex(({ id }) => id === port);
  if (index === undefined || index < 0) return null;
  return {
    x: node.x + (side === "input" ? 0 : (node.width ?? WIDTH)),
    y: node.y + HEADER + PAD + PORT * (index + 0.5),
  };
}

function curve(from: Place, to: Place) {
  const across = Math.abs(to.x - from.x) / 2;
  const back = to.x < from.x;
  const reach = back ? Math.min(160, Math.max(80, across)) : Math.max(32, across);
  // A line going back dips below what's between, so it isn't hidden behind it.
  const dip = back ? 110 : 0;
  return `M${from.x} ${from.y}C${from.x + reach} ${from.y + dip} ${to.x - reach} ${to.y + dip} ${to.x} ${to.y}`;
}

/** Whether you can get from one node to another by following the lines. */
function leadsTo(edges: EditorEdge[], from: string, to: string) {
  const seen = new Set<string>();
  const next = [from];
  while (next.length > 0) {
    const node = next.pop() as string;
    if (node === to) return true;
    if (seen.has(node)) continue;
    seen.add(node);
    for (const edge of edges) if (edge.source === node) next.push(edge.target);
  }
  return false;
}

type NodeEditorProps = Omit<React.ComponentProps<"div">, "children" | "onChange"> & {
  nodes?: EditorNode[];
  defaultNodes?: EditorNode[];
  onNodesChange?: (nodes: EditorNode[]) => void;
  edges?: EditorEdge[];
  defaultEdges?: EditorEdge[];
  onEdgesChange?: (edges: EditorEdge[]) => void;
  /** What goes below a node's ports. */
  renderNode?: (node: EditorNode) => React.ReactNode;
  /** Return false to refuse a line. Asked as well as the usual rules. */
  canConnect?: (edge: EditorEdge) => boolean;
  /** Lets lines go round in a circle. */
  loops?: boolean;
  /** Lines nodes up on a grid this many pixels wide. Default 10, and 0 for none. */
  snap?: number;
  onSelectionChange?: (ids: { nodes: string[]; edges: string[] }) => void;
  /** Shows a small map of everything in the corner. */
  minimap?: boolean;
  /** To look at, but not to change. */
  readOnly?: boolean;
  /** Names the canvas for screen readers. Default "Flow". */
  label?: string;
};

type Action =
  | { type: "pan"; from: Place; view: Viewport }
  | { type: "move"; from: Place; places: Map<string, Place>; moved: boolean }
  | { type: "select"; from: Place }
  | { type: "connect"; from: Place };

const noNodes: EditorNode[] = [];
const noEdges: EditorEdge[] = [];
const ZOOMS = { min: 0.3, max: 2 };

let made = 0;

function NodeEditor({
  nodes: nodesProp,
  defaultNodes = noNodes,
  onNodesChange,
  edges: edgesProp,
  defaultEdges = noEdges,
  onEdgesChange,
  renderNode,
  canConnect,
  loops = false,
  snap = 10,
  onSelectionChange,
  minimap = false,
  readOnly = false,
  label = "Flow",
  className,
  ...props
}: NodeEditorProps) {
  const reduced = useReducedMotionConfig();
  const [ownNodes, setOwnNodes] = React.useState(defaultNodes);
  const [ownEdges, setOwnEdges] = React.useState(defaultEdges);
  const nodes = nodesProp ?? ownNodes;
  const edges = edgesProp ?? ownEdges;
  const changeNodes = (next: EditorNode[]) => {
    if (nodesProp === undefined) setOwnNodes(next);
    onNodesChange?.(next);
  };
  const changeEdges = (next: EditorEdge[]) => {
    if (edgesProp === undefined) setOwnEdges(next);
    onEdgesChange?.(next);
  };

  const canvas = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  const [view, setView] = React.useState<Viewport>({ x: 24, y: 24, zoom: 1 });
  const latestView = React.useRef(view);
  latestView.current = view;
  // Buttons and keys glide the view. Fingers and wheels move it directly.
  const [gliding, setGliding] = React.useState(false);
  const [chosen, setChosen] = React.useState<{ nodes: string[]; edges: string[] }>({
    nodes: [],
    edges: [],
  });
  const [linking, setLinking] = React.useState<{ end: End; to: Place | null } | null>(null);
  const [area, setArea] = React.useState<{ a: Place; b: Place } | null>(null);
  const [message, setMessage] = React.useState("");
  const action = React.useRef<Action | null>(null);
  const fingers = React.useRef(new Map<number, Place>());
  const id = React.useId();

  const select = (next: { nodes: string[]; edges: string[] }) => {
    setChosen(next);
    onSelectionChange?.(next);
  };

  /* ---------------------------------------- Looking around --------------------------------- */

  const showAll = (within = size, glide = true) => {
    if (nodes.length === 0 || within.width === 0) return;
    const left = Math.min(...nodes.map(({ x }) => x));
    const top = Math.min(...nodes.map(({ y }) => y));
    const right = Math.max(...nodes.map(({ x, width = WIDTH }) => x + width));
    const bottom = Math.max(
      ...nodes.map((node) => {
        const box = canvas.current?.querySelector<HTMLElement>(
          `[data-node="${CSS.escape(node.id)}"]`,
        );
        return node.y + (box?.offsetHeight || heightOf(node));
      }),
    );
    const zoom = Math.max(
      ZOOMS.min,
      Math.min(1, (within.width - 48) / (right - left), (within.height - 48) / (bottom - top)),
    );
    setGliding(glide);
    setView({
      zoom,
      x: (within.width - (right - left) * zoom) / 2 - left * zoom,
      y: (within.height - (bottom - top) * zoom) / 2 - top * zoom,
    });
  };

  const firstFit = React.useRef(showAll);
  firstFit.current = showAll;
  React.useLayoutEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let fitted = false;
    const measure = () => {
      const next = { width: element.clientWidth, height: element.clientHeight };
      setSize(next);
      // Once there's a size to fit to, such as after a tab opens.
      if (!fitted && next.width > 0) {
        fitted = true;
        firstFit.current(next, false);
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  /** Zooms, keeping the same thing under a point of the canvas. */
  const zoomAt = React.useCallback((at: Place, by: number) => {
    setView((now) => {
      const zoom = Math.min(ZOOMS.max, Math.max(ZOOMS.min, now.zoom * by));
      const ratio = zoom / now.zoom;
      return { zoom, x: at.x - (at.x - now.x) * ratio, y: at.y - (at.y - now.y) * ratio };
    });
  }, []);
  const zoomStep = (by: number) => {
    setGliding(true);
    zoomAt({ x: size.width / 2, y: size.height / 2 }, by);
  };

  React.useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    // By hand, as React's own can't stop the page from zooming too.
    const onWheel = (event: WheelEvent) => {
      // A plain scroll is left to the page. Pinching a trackpad arrives with ctrlKey.
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const box = element.getBoundingClientRect();
      setGliding(false);
      zoomAt(
        { x: event.clientX - box.left, y: event.clientY - box.top },
        Math.exp(-Math.max(-60, Math.min(60, event.deltaY)) * 0.01),
      );
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  /** A point of the screen, on the canvas before it's moved or zoomed. */
  const toCanvas = (event: { clientX: number; clientY: number }): Place => {
    const box = canvas.current?.getBoundingClientRect();
    const { x, y, zoom } = latestView.current;
    return {
      x: (event.clientX - (box?.left ?? 0) - x) / zoom,
      y: (event.clientY - (box?.top ?? 0) - y) / zoom,
    };
  };

  /** Brings a node into view when the focus gets to it. */
  const reveal = (node: EditorNode) => {
    const { x, y, zoom } = latestView.current;
    const left = node.x * zoom + x;
    const top = node.y * zoom + y;
    const right = left + (node.width ?? WIDTH) * zoom;
    const bottom = top + heightOf(node) * zoom;
    const by = (start: number, end: number, room: number) =>
      start < 12 ? 12 - start : end > room - 12 ? Math.max(12 - start, room - 12 - end) : 0;
    const moveX = by(left, right, size.width);
    const moveY = by(top, bottom, size.height);
    if (moveX === 0 && moveY === 0) return;
    setGliding(true);
    setView({ zoom, x: x + moveX, y: y + moveY });
  };

  /* ---------------------------------------- Joining ---------------------------------------- */

  const placeOfEnd = ({ node, port, side }: End) => {
    const found = nodes.find((each) => each.id === node);
    return found ? portPlace(found, port, side) : null;
  };
  const portOf = ({ node, port, side }: End) =>
    nodes
      .find((each) => each.id === node)
      ?.[side === "input" ? "inputs" : "outputs"]?.find((each) => each.id === port);

  /** The line between two ports, or null if they can't be joined. */
  const lineBetween = (a: End, b: End): EditorEdge | null => {
    if (a.side === b.side) return null;
    const [from, to] = a.side === "output" ? [a, b] : [b, a];
    const edge: EditorEdge = {
      id: `${from.node}.${from.port}-${to.node}.${to.port}`,
      source: from.node,
      sourcePort: from.port,
      target: to.node,
      targetPort: to.port,
    };
    const there = edges.some(
      (each) =>
        each.source === edge.source &&
        each.sourcePort === edge.sourcePort &&
        each.target === edge.target &&
        each.targetPort === edge.targetPort,
    );
    if (there || (!loops && leadsTo(edges, to.node, from.node))) return null;
    return canConnect && !canConnect(edge) ? null : edge;
  };

  const join = (a: End, b: End) => {
    const line = lineBetween(a, b);
    const names = (end: End) =>
      `${nodes.find(({ id }) => id === end.node)?.title}, ${portOf(end)?.label}`;
    setLinking(null);
    if (!line) {
      setMessage("Those can't be joined.");
      return;
    }
    const input = a.side === "input" ? a : b;
    // An input takes one line, so a new one takes the place of the last.
    const kept = portOf(input)?.multiple
      ? edges
      : edges.filter(
          ({ target, targetPort }) => target !== input.node || targetPort !== input.port,
        );
    made += 1;
    const taken = edges.some((edge) => edge.id === line.id);
    changeEdges([...kept, taken ? { ...line, id: `${line.id}-${made}` } : line]);
    setMessage(`Joined ${names(a)} to ${names(b)}.`);
  };

  /** The port nearest to a point that the line being drawn could go to. */
  const nearest = (point: Place, from: End): End | null => {
    let best: End | null = null;
    let least = NEAR / latestView.current.zoom;
    for (const node of nodes) {
      const side = from.side === "input" ? "output" : "input";
      for (const port of (side === "input" ? node.inputs : node.outputs) ?? []) {
        const place = portPlace(node, port.id, side);
        const end: End = { node: node.id, port: port.id, side };
        if (!place) continue;
        const distance = Math.hypot(place.x - point.x, place.y - point.y);
        if (distance < least && lineBetween(from, end)) {
          best = end;
          least = distance;
        }
      }
    }
    return best;
  };
  const target = linking?.to ? nearest(linking.to, linking.end) : null;

  const pressPort = (end: End) => {
    if (readOnly) return;
    if (!linking) {
      setLinking({ end, to: null });
      setMessage("Now choose the port to join it to. Escape to stop.");
    } else if (linking.end.node === end.node && linking.end.port === end.port) setLinking(null);
    else join(linking.end, end);
  };

  /* ---------------------------------------- Changing --------------------------------------- */

  const remove = () => {
    if (readOnly || (chosen.nodes.length === 0 && chosen.edges.length === 0)) return;
    const keptEdges = edges.filter(
      (edge) =>
        !chosen.edges.includes(edge.id) &&
        !chosen.nodes.includes(edge.source) &&
        !chosen.nodes.includes(edge.target),
    );
    if (keptEdges.length < edges.length) changeEdges(keptEdges);
    if (chosen.nodes.length > 0) changeNodes(nodes.filter(({ id }) => !chosen.nodes.includes(id)));
    const count = chosen.nodes.length + chosen.edges.length;
    setMessage(`Removed ${count} ${count === 1 ? "item" : "items"}.`);
    select({ nodes: [], edges: [] });
    canvas.current?.focus();
  };

  const round = (value: number) => (snap > 0 ? Math.round(value / snap) * snap : Math.round(value));

  const onKeyDown = (event: React.KeyboardEvent) => {
    const element = event.target as HTMLElement;
    // Whatever is inside a node keeps its own keys.
    if (element.closest("input, textarea, select, [contenteditable=true]")) return;
    if (event.key === "Escape") {
      if (linking) setLinking(null);
      else if (chosen.nodes.length > 0 || chosen.edges.length > 0) select({ nodes: [], edges: [] });
      else return;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      return remove();
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
      event.preventDefault();
      return select({ nodes: nodes.map(({ id }) => id), edges: [] });
    }
    const arrow = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[
      event.key
    ];
    if (!arrow) return;
    const [x = 0, y = 0] = arrow;
    if (element === canvas.current) {
      event.preventDefault();
      setGliding(true);
      setView((now) => ({ ...now, x: now.x - x * 60, y: now.y - y * 60 }));
    } else if (element.matches("[data-node]") && !readOnly) {
      event.preventDefault();
      const own = element.dataset.node ?? "";
      const moving = chosen.nodes.includes(own) ? chosen.nodes : [own];
      const step = (snap || 1) * (event.shiftKey ? 5 : 1);
      changeNodes(
        nodes.map((node) =>
          moving.includes(node.id) ? { ...node, x: node.x + x * step, y: node.y + y * step } : node,
        ),
      );
    }
  };

  /* ---------------------------------------- The pointer ------------------------------------ */

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button > 1) return;
    const element = event.target as HTMLElement;
    if (element.closest("[data-controls]")) return;
    setGliding(false);
    if (event.pointerType === "touch") {
      fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (fingers.current.size > 1) {
        // Two fingers look around, whatever the first one was up to.
        action.current = null;
        setLinking(null);
        return;
      }
    }
    const from = toCanvas(event);
    const port = element.closest<HTMLElement>("[data-port]");
    const box = element.closest<HTMLElement>("[data-node]");
    if (port) {
      if (readOnly || linking) return;
      const end: End = {
        node: box?.dataset.node ?? "",
        port: port.dataset.port ?? "",
        side: port.dataset.side as End["side"],
      };
      action.current = { type: "connect", from };
      draggedPort.current = false;
      port.setPointerCapture?.(event.pointerId);
      pending.current = end;
      return;
    }
    if (box) {
      const inside = element.closest("button, input, textarea, select, a, label, [data-no-drag]");
      if (inside && box.contains(inside)) return;
      const own = box.dataset.node ?? "";
      const add = event.shiftKey || event.metaKey || event.ctrlKey;
      const already = chosen.nodes.includes(own);
      const next = add
        ? already
          ? chosen.nodes.filter((each) => each !== own)
          : [...chosen.nodes, own]
        : already
          ? chosen.nodes
          : [own];
      select({ nodes: next, edges: add ? chosen.edges : [] });
      if (readOnly || !next.includes(own)) return;
      action.current = {
        type: "move",
        from,
        moved: false,
        places: new Map(
          nodes.filter(({ id }) => next.includes(id)).map(({ id, x, y }) => [id, { x, y }]),
        ),
      };
    } else if (element.closest("[data-edge]")) {
      return;
    } else if (event.shiftKey && event.button === 0) {
      action.current = { type: "select", from };
      setArea({ a: from, b: from });
    } else {
      action.current = {
        type: "pan",
        from: { x: event.clientX, y: event.clientY },
        view: latestView.current,
      };
    }
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  /** The port a drag started from, until it's clear whether it's a drag or a press. */
  const pending = React.useRef<End | null>(null);
  const draggedPort = React.useRef(false);

  const onPointerMove = (event: React.PointerEvent) => {
    const before = fingers.current.get(event.pointerId);
    if (before && fingers.current.size > 1) {
      const other = [...fingers.current].find(([key]) => key !== event.pointerId)?.[1];
      const now = { x: event.clientX, y: event.clientY };
      fingers.current.set(event.pointerId, now);
      const box = canvas.current?.getBoundingClientRect();
      if (!other || !box) return;
      const was = Math.hypot(before.x - other.x, before.y - other.y);
      const is = Math.hypot(now.x - other.x, now.y - other.y);
      zoomAt({ x: other.x - box.left, y: other.y - box.top }, was > 0 ? is / was : 1);
      return;
    }
    const current = action.current;
    if (!current) {
      // After a press on a port, the line follows the pointer to the next one.
      if (linking && event.pointerType === "mouse") setLinking({ ...linking, to: toCanvas(event) });
      return;
    }
    const to = toCanvas(event);
    if (current.type === "pan") {
      const { from, view: start } = current;
      setView({
        ...start,
        x: start.x + event.clientX - from.x,
        y: start.y + event.clientY - from.y,
      });
    } else if (current.type === "move") {
      const x = to.x - current.from.x;
      const y = to.y - current.from.y;
      if (!current.moved && Math.hypot(x, y) * latestView.current.zoom < 3) return;
      current.moved = true;
      changeNodes(
        nodes.map((node) => {
          const place = current.places.get(node.id);
          return place ? { ...node, x: round(place.x + x), y: round(place.y + y) } : node;
        }),
      );
    } else if (current.type === "select") {
      setArea({ a: current.from, b: to });
    } else if (pending.current) {
      const far = Math.hypot(to.x - current.from.x, to.y - current.from.y);
      if (!linking && far * latestView.current.zoom < 4) return;
      draggedPort.current = true;
      setLinking({ end: pending.current, to });
    }
  };

  const onPointerUp = (event: React.PointerEvent) => {
    fingers.current.delete(event.pointerId);
    const current = action.current;
    action.current = null;
    if (!current) return;
    if (current.type === "pan") {
      const moved = Math.hypot(event.clientX - current.from.x, event.clientY - current.from.y) > 3;
      if (moved) return;
      setLinking(null);
      if (chosen.nodes.length > 0 || chosen.edges.length > 0) select({ nodes: [], edges: [] });
    } else if (current.type === "select" && area) {
      const left = Math.min(area.a.x, area.b.x);
      const right = Math.max(area.a.x, area.b.x);
      const top = Math.min(area.a.y, area.b.y);
      const bottom = Math.max(area.a.y, area.b.y);
      const inside = nodes.filter(
        (node) =>
          node.x < right &&
          node.x + (node.width ?? WIDTH) > left &&
          node.y < bottom &&
          node.y + heightOf(node) > top,
      );
      select({ nodes: inside.map(({ id }) => id), edges: [] });
      setArea(null);
    } else if (current.type === "connect") {
      pending.current = null;
      if (linking) {
        const end = nearest(toCanvas(event), linking.end);
        if (end) join(linking.end, end);
        else setLinking(null);
      }
    }
  };

  const onPointerCancel = (event: React.PointerEvent) => {
    fingers.current.delete(event.pointerId);
    action.current = null;
    pending.current = null;
    setArea(null);
    setLinking(null);
  };

  /* ---------------------------------------- Drawing ---------------------------------------- */

  const transform = `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`;
  const glide = gliding && !reduced;
  // Further apart when zoomed out, or the dots would run together.
  const gap = 20 * view.zoom * (view.zoom < 0.6 ? 2 : 1);
  const linkStart = linking && placeOfEnd(linking.end);
  const linkEnd = target ? placeOfEnd(target) : linking?.to;

  return (
    // biome-ignore lint/a11y/useSemanticElements: a canvas of nodes, not form fields
    <div
      ref={canvas}
      role="group"
      aria-label={label}
      aria-describedby={`${id}-help`}
      data-slot="node-editor"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrows look around while it has the focus
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      style={{
        backgroundImage: "radial-gradient(var(--border) 1.25px, transparent 1.25px)",
        backgroundSize: `${gap}px ${gap}px`,
        backgroundPosition: `${view.x - gap / 2}px ${view.y - gap / 2}px`,
      }}
      className={cn(
        // Clipped, not hidden: hidden could still be scrolled by focusing something outside.
        "relative h-112 w-full touch-none overflow-clip rounded-xl border bg-background text-sm outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40",
        "cursor-grab active:cursor-grabbing",
        linking && "cursor-crosshair",
        className,
      )}
      {...props}
    >
      <p id={`${id}-help`} className="sr-only">
        Tab goes from node to node.
        {!readOnly && " The arrows move one, Delete removes it, and Enter on two ports joins them."}
      </p>

      <div
        style={{ transform }}
        className={cn(
          "absolute top-0 left-0 origin-top-left",
          glide && "transition-transform duration-(--duration-slow) ease-(--ease-smooth)",
        )}
      >
        {/* biome-ignore lint/a11y/noSvgWithoutTitle: each line has a name of its own */}
        <svg className="pointer-events-none absolute size-px overflow-visible">
          <AnimatePresence initial={false}>
            {edges.map((edge) => {
              const source = nodes.find((node) => node.id === edge.source);
              const end = nodes.find((node) => node.id === edge.target);
              const from = source && portPlace(source, edge.sourcePort, "output");
              const to = end && portPlace(end, edge.targetPort, "input");
              if (!source || !end || !from || !to) return null;
              return (
                <Line
                  key={edge.id}
                  id={edge.id}
                  path={curve(from, to)}
                  name={`${source.title} to ${end.title}`}
                  color={source.outputs?.find((port) => port.id === edge.sourcePort)?.color}
                  flowing={Boolean(edge.flowing) && !reduced}
                  selected={chosen.edges.includes(edge.id)}
                  reduced={Boolean(reduced)}
                  onSelect={(add) =>
                    select(
                      add
                        ? { ...chosen, edges: [...chosen.edges, edge.id] }
                        : { nodes: [], edges: [edge.id] },
                    )
                  }
                />
              );
            })}
          </AnimatePresence>
          {linking && linkStart && linkEnd && (
            <path
              d={
                linking.end.side === "output"
                  ? curve(linkStart, linkEnd)
                  : curve(linkEnd, linkStart)
              }
              fill="none"
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray={target ? undefined : "5 5"}
              className="stroke-primary"
            />
          )}
        </svg>

        <AnimatePresence initial={false}>
          {nodes.map((node) => (
            <NodeBox
              key={node.id}
              node={node}
              selected={chosen.nodes.includes(node.id)}
              edges={edges}
              linking={linking?.end ?? null}
              target={target}
              allowed={(end) => !linking || lineBetween(linking.end, end) !== null}
              readOnly={readOnly}
              reduced={Boolean(reduced)}
              onFocus={() => reveal(node)}
              onSelect={() =>
                select({
                  nodes: chosen.nodes.includes(node.id)
                    ? chosen.nodes.filter((each) => each !== node.id)
                    : [...chosen.nodes, node.id],
                  edges: [],
                })
              }
              onPortPress={(end) => {
                // The press that ends a drag isn't one of its own.
                if (draggedPort.current) draggedPort.current = false;
                else pressPort(end);
              }}
            >
              {renderNode?.(node)}
            </NodeBox>
          ))}
        </AnimatePresence>

        {area && (
          <div
            aria-hidden="true"
            style={{
              left: Math.min(area.a.x, area.b.x),
              top: Math.min(area.a.y, area.b.y),
              width: Math.abs(area.a.x - area.b.x),
              height: Math.abs(area.a.y - area.b.y),
            }}
            className="absolute rounded-sm border border-primary bg-primary/10"
          />
        )}
      </div>

      <div
        data-controls=""
        className="absolute bottom-3 left-3 flex cursor-default overflow-hidden rounded-md border bg-surface text-surface-foreground shadow-sm"
      >
        <Control label="Zoom out" onClick={() => zoomStep(0.8)} disabled={view.zoom <= ZOOMS.min}>
          <path d="M5 12h14" />
        </Control>
        <Control label="Zoom in" onClick={() => zoomStep(1.25)} disabled={view.zoom >= ZOOMS.max}>
          <path d="M5 12h14M12 5v14" />
        </Control>
        <Control label="Show everything" onClick={() => showAll()}>
          <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />
        </Control>
      </div>

      {minimap && size.width > 0 && nodes.length > 0 && (
        <Minimap
          nodes={nodes}
          selected={chosen.nodes}
          view={view}
          size={size}
          onGo={(place) => {
            setGliding(false);
            setView((now) => ({
              ...now,
              x: size.width / 2 - place.x * now.zoom,
              y: size.height / 2 - place.y * now.zoom,
            }));
          }}
        />
      )}

      <span role="status" className="sr-only">
        {message}
      </span>
    </div>
  );
}

function Control({
  label,
  children,
  ...props
}: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 cursor-pointer place-items-center outline-none transition-colors not-first:border-l hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-default disabled:opacity-40"
      {...props}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        {children}
      </svg>
    </button>
  );
}

function Line({
  id,
  path,
  name,
  color,
  flowing,
  selected,
  reduced,
  onSelect,
}: {
  id: string;
  path: string;
  name: string;
  color?: string;
  flowing: boolean;
  selected: boolean;
  reduced: boolean;
  onSelect: (add: boolean) => void;
}) {
  return (
    <motion.g
      exit={{ opacity: 0, transition: { duration: duration.fast } }}
      style={color ? ({ "--line": color } as React.CSSProperties) : undefined}
    >
      {/* Wider than it looks, to be easy to press. */}
      {/* biome-ignore lint/a11y/useSemanticElements: a line in a drawing can't be a button element */}
      <path
        d={path}
        data-edge={id}
        role="button"
        tabIndex={0}
        aria-label={`Line from ${name}`}
        aria-pressed={selected}
        fill="none"
        stroke="transparent"
        strokeWidth={16}
        onClick={(event) => onSelect(event.shiftKey)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          onSelect(event.shiftKey);
        }}
        className="peer pointer-events-[stroke] cursor-pointer outline-none"
        style={{ pointerEvents: "stroke" }}
      />
      <motion.path
        d={path}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: duration.slow, ease: ease.smooth }}
        className={cn(
          "transition-[stroke,stroke-width] duration-(--duration-fast) peer-hover:stroke-3 peer-focus-visible:stroke-primary peer-focus-visible:stroke-3",
          selected ? "stroke-primary stroke-3" : color ? "stroke-(--line)" : "stroke-foreground/35",
        )}
      />
      {flowing && (
        <path
          d={path}
          fill="none"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray="1 15"
          className={color ? "stroke-(--line)" : "stroke-primary"}
        >
          <animate
            attributeName="stroke-dashoffset"
            from="16"
            to="0"
            dur="0.6s"
            repeatCount="indefinite"
          />
        </path>
      )}
    </motion.g>
  );
}

function NodeBox({
  node,
  selected,
  edges,
  linking,
  target,
  allowed,
  readOnly,
  reduced,
  onFocus,
  onSelect,
  onPortPress,
  children,
}: {
  node: EditorNode;
  selected: boolean;
  edges: EditorEdge[];
  linking: End | null;
  target: End | null;
  allowed: (end: End) => boolean;
  readOnly: boolean;
  reduced: boolean;
  onFocus: () => void;
  onSelect: () => void;
  onPortPress: (end: End) => void;
  children?: React.ReactNode;
}) {
  const { inputs = [], outputs = [], status } = node;
  const port = (item: NodePort, index: number, side: End["side"]) => {
    const end: End = { node: node.id, port: item.id, side };
    const same = (other: End | null) =>
      other?.node === node.id && other.port === item.id && other.side === side;
    const joined = edges.some((edge) =>
      side === "input"
        ? edge.target === node.id && edge.targetPort === item.id
        : edge.source === node.id && edge.sourcePort === item.id,
    );
    const open = !linking || same(linking) || allowed(end);
    return (
      <button
        key={item.id}
        type="button"
        data-port={item.id}
        data-side={side}
        disabled={readOnly}
        aria-label={`${side === "input" ? "Input" : "Output"}: ${item.label}${joined ? ", joined" : ""}`}
        aria-pressed={same(linking)}
        onClick={() => onPortPress(end)}
        style={{
          top: HEADER + PAD + PORT * index,
          height: PORT,
          ...(item.color ? ({ "--port": item.color } as React.CSSProperties) : {}),
        }}
        className={cn(
          "group/port absolute flex max-w-1/2 items-center gap-2 text-xs text-muted-foreground outline-none transition-opacity enabled:cursor-crosshair",
          side === "input" ? "-left-2" : "-right-2 flex-row-reverse",
          !open && "opacity-30",
        )}
      >
        <span
          className={cn(
            "grid size-4 shrink-0 place-items-center rounded-full border-2 bg-surface transition-[scale,border-color] duration-(--duration-base) ease-(--ease-spring)",
            item.color ? "border-(--port)" : "border-muted-foreground/60",
            "group-enabled/port:group-hover/port:scale-125 group-focus-visible/port:scale-125 group-focus-visible/port:ring-2 group-focus-visible/port:ring-ring",
            (same(linking) || same(target)) && "scale-140 border-primary",
          )}
        >
          <span
            className={cn(
              "size-1.5 rounded-full transition-[scale] duration-(--duration-base) ease-(--ease-spring)",
              item.color ? "bg-(--port)" : "bg-muted-foreground",
              !joined && "scale-0",
            )}
          />
        </span>
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  return (
    <motion.div
      role="group"
      aria-label={[node.title, status, selected && "selected"].filter(Boolean).join(", ")}
      data-slot="node"
      data-node={node.id}
      tabIndex={0}
      onFocus={(event) => {
        // A press brings the focus too, and shouldn't move the canvas under the pointer.
        if (event.target.matches(":focus-visible")) onFocus();
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onSelect();
      }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{
        opacity: 0,
        ...(reduced ? {} : { scale: 0.8 }),
        transition: { duration: duration.fast, ease: ease.smooth },
      }}
      transition={spring.snappy}
      style={{ left: node.x, top: node.y, width: node.width ?? WIDTH }}
      className={cn(
        "absolute rounded-lg border bg-surface text-surface-foreground shadow-sm outline-none transition-[border-color,box-shadow]",
        !readOnly && "cursor-grab active:cursor-grabbing",
        "hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
        selected && "z-10 border-primary shadow-md ring-1 ring-primary",
        status === "failed" && !selected && "border-destructive",
      )}
    >
      <div style={{ height: HEADER }} className="flex items-center gap-2 border-b px-3">
        {node.icon && (
          <span aria-hidden="true" className="shrink-0 text-muted-foreground [&>svg]:size-4">
            {node.icon}
          </span>
        )}
        <span className="truncate font-medium">{node.title}</span>
        {status && <Status status={status} reduced={reduced} />}
      </div>
      <div style={{ height: Math.max(inputs.length, outputs.length) * PORT + PAD * 2 }}>
        {inputs.map((item, index) => port(item, index, "input"))}
        {outputs.map((item, index) => port(item, index, "output"))}
      </div>
      {children && <div className="border-t p-3">{children}</div>}
    </motion.div>
  );
}

function Status({
  status,
  reduced,
}: {
  status: NonNullable<EditorNode["status"]>;
  reduced: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(
        "ml-auto size-4 shrink-0",
        status === "running" && "animate-spin text-primary motion-reduce:animate-none",
        status === "done" && "text-emerald-600 dark:text-emerald-400",
        status === "failed" && "text-destructive",
      )}
    >
      <motion.path
        key={status}
        d={
          {
            running: "M21 12a9 9 0 1 1-6-8.5",
            done: "M20 6 9 17l-5-5",
            failed: "M18 6 6 18M6 6l12 12",
          }[status]
        }
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: duration.slow, ease: ease.smooth }}
      />
    </svg>
  );
}

const MAP = { width: 132, height: 84 };

function Minimap({
  nodes,
  selected,
  view,
  size,
  onGo,
}: {
  nodes: EditorNode[];
  selected: string[];
  view: Viewport;
  size: { width: number; height: number };
  onGo: (place: Place) => void;
}) {
  const seen = {
    x: -view.x / view.zoom,
    y: -view.y / view.zoom,
    width: size.width / view.zoom,
    height: size.height / view.zoom,
  };
  const left = Math.min(seen.x, ...nodes.map(({ x }) => x));
  const top = Math.min(seen.y, ...nodes.map(({ y }) => y));
  const right = Math.max(seen.x + seen.width, ...nodes.map(({ x, width = WIDTH }) => x + width));
  const bottom = Math.max(seen.y + seen.height, ...nodes.map((node) => node.y + heightOf(node)));
  const scale = Math.max((right - left) / MAP.width, (bottom - top) / MAP.height);
  const start = {
    x: (left + right) / 2 - (MAP.width * scale) / 2,
    y: (top + bottom) / 2 - (MAP.height * scale) / 2,
  };
  const go = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onGo({
      x: start.x + ((event.clientX - box.left) / box.width) * MAP.width * scale,
      y: start.y + ((event.clientY - box.top) / box.height) * MAP.height * scale,
    });
  };
  return (
    <svg
      data-controls=""
      aria-hidden="true"
      viewBox={`${start.x} ${start.y} ${MAP.width * scale} ${MAP.height * scale}`}
      width={MAP.width}
      height={MAP.height}
      onPointerDown={go}
      onPointerMove={(event) => {
        if (event.buttons === 1) go(event);
      }}
      className="absolute right-3 bottom-3 cursor-pointer rounded-md border bg-surface shadow-sm max-sm:hidden"
    >
      {nodes.map((node) => (
        <rect
          key={node.id}
          x={node.x}
          y={node.y}
          width={node.width ?? WIDTH}
          height={heightOf(node)}
          rx={8}
          className={selected.includes(node.id) ? "fill-primary" : "fill-muted-foreground/40"}
        />
      ))}
      <rect
        {...seen}
        rx={4 * scale}
        strokeWidth={1.5 * scale}
        className="fill-primary/5 stroke-primary"
      />
    </svg>
  );
}

export { type EditorEdge, type EditorNode, NodeEditor, type NodeEditorProps, type NodePort };
