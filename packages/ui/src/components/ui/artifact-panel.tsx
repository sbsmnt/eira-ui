"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { CopyButton } from "@/components/ui/copy-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A place beside the chat for what the AI makes: a page, a document, a file of code. It slides
 * in next to the conversation, shows the work as a preview or as code, and keeps every version.
 *
 *   <ArtifactWorkspace artifacts={artifacts} className="h-dvh">
 *     <ArtifactMain>
 *       <ChatThread>… <ArtifactCard artifact="timer" version={1} /> …</ChatThread>
 *     </ArtifactMain>
 *     <ArtifactPanel />
 *   </ArtifactWorkspace>
 *
 * Each artifact has a list of `versions`, oldest first, with its `code`, a `preview`, or both.
 * While one is `streaming`, the panel shows the code arriving and follows it, unless you
 * scroll up; once it's done it turns to the preview. Open one yourself with `active`.
 *
 * Drag the edge to resize it, or use the arrow keys on it. Where there's no room for both, the
 * panel covers the chat instead. Escape closes it, and the focus goes back to the card.
 *
 * Show HTML from a model with `ArtifactFrame`, never by putting it in your own page: the frame
 * is sandboxed, so its scripts can't reach your site, its cookies or the person's session.
 */

type ArtifactVersion = {
  code?: string;
  /** What it looks like: an ArtifactFrame, a document, a chart… */
  preview?: React.ReactNode;
};

type Artifact = {
  id: string;
  title: string;
  /** What it is, such as "Web page". Shown on its card and under its title. */
  description?: string;
  icon?: React.ReactNode;
  /** Oldest first. The last one is shown unless another is picked. */
  versions: ArtifactVersion[];
  /** The last version is still being written. */
  streaming?: boolean;
  /** The code's language, such as "html". */
  lang?: string;
  /** Adds a download button, which saves the code under this name. */
  filename?: string;
};

type View = "preview" | "code";

type WorkspaceContextValue = {
  artifacts: Artifact[];
  activeId: string | null;
  /** The version picked by hand, from 1, for each artifact. Otherwise it's the last. */
  versionOf: (artifact: Artifact) => number;
  pickVersion: (id: string, version: number | null) => void;
  view: View | null;
  setView: (view: View) => void;
  open: (id: string, version: number | null, opener: HTMLElement) => void;
  close: () => void;
  size: number;
  setSize: (size: number) => void;
  resizing: boolean;
  setResizing: (resizing: boolean) => void;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  compact: boolean;
  covering: boolean;
  root: React.RefObject<HTMLDivElement | null>;
  panel: React.RefObject<HTMLElement | null>;
  panelId: string;
  onRestore?: (artifact: Artifact, version: number) => void;
};

const WorkspaceContext = React.createContext<WorkspaceContextValue | null>(null);

function useWorkspace(part: string) {
  const context = React.useContext(WorkspaceContext);
  if (!context) throw new Error(`${part} must be used within <ArtifactWorkspace>`);
  return context;
}

const MIN_SIZE = 30;
const MAX_SIZE = 75;
/** Narrower than this, in pixels, the panel covers the chat. */
const COMPACT = 640;

type ArtifactWorkspaceProps = React.ComponentProps<"div"> & {
  artifacts: Artifact[];
  /** The id of the one that's open, or null. */
  active?: string | null;
  defaultActive?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** Called to bring back an older version. Adds a "Restore" button when you look at one. */
  onRestore?: (artifact: Artifact, version: number) => void;
  /** The panel's share of the width, in percent. Default 55. */
  defaultSize?: number;
};

/** Holds the conversation and the panel. Give it a height. */
function ArtifactWorkspace({
  artifacts,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  onRestore,
  defaultSize = 55,
  className,
  children,
  ...props
}: ArtifactWorkspaceProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultActive);
  const wanted = activeProp === undefined ? uncontrolled : activeProp;
  const artifact = artifacts.find(({ id }) => id === wanted);
  const activeId = artifact?.id ?? null;
  const [picked, setPicked] = React.useState<Record<string, { version: number; of: number }>>({});
  const [view, setView] = React.useState<View | null>(null);
  const [size, setSizeState] = React.useState(defaultSize);
  const [resizing, setResizing] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const [compact, setCompact] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  const panel = React.useRef<HTMLElement>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const takeFocus = React.useRef(false);
  const panelId = React.useId();
  const covering = activeId !== null && (compact || expanded);

  React.useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth;
      if (width > 0) setCompact(width < COMPACT);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Another artifact, or new writing, starts from the view that suits it.
  const streaming = artifact?.streaming ?? false;
  const [shown, setShown] = React.useState({ activeId, streaming });
  if (shown.activeId !== activeId || shown.streaming !== streaming) {
    setShown({ activeId, streaming });
    if (shown.activeId !== activeId || streaming) setView(null);
    if (activeId === null) setExpanded(false);
  }

  // Into the panel when it was asked for or hides where you were, and back again afterwards.
  const lastId = React.useRef(activeId);
  React.useEffect(() => {
    const focused = document.activeElement;
    const lost = !focused || focused === document.body;
    if (activeId !== null) {
      const hidden =
        covering && !panel.current?.contains(focused) && root.current?.contains(focused);
      if (takeFocus.current || hidden) panel.current?.focus({ preventScroll: true });
    } else if (lastId.current !== null && (lost || panel.current?.contains(focused))) {
      // Opened by the app rather than from a card, it goes to the artifact's latest card.
      const cards = root.current?.querySelectorAll<HTMLElement>("[data-slot=artifact-card]");
      const own = [...(cards ?? [])].filter((card) => card.dataset.artifact === lastId.current);
      const from = opener.current?.isConnected ? opener.current : own.at(-1);
      from?.focus({ preventScroll: true });
    }
    if (activeId === null) opener.current = null;
    lastId.current = activeId;
    takeFocus.current = false;
  }, [activeId, covering]);

  const setActive = (id: string | null) => {
    if (activeProp === undefined) setUncontrolled(id);
    if (id !== activeId) onActiveChange?.(id);
  };
  const pickVersion = (id: string, version: number | null) =>
    setPicked((was) => {
      const { [id]: _, ...rest } = was;
      const of = artifacts.find((each) => each.id === id)?.versions.length ?? 0;
      return version === null || version >= of ? rest : { ...rest, [id]: { version, of } };
    });

  const value: WorkspaceContextValue = {
    artifacts,
    activeId,
    versionOf: ({ id, versions }) => {
      const pick = picked[id];
      // A new version takes over from whichever older one was open.
      return pick?.of === versions.length ? pick.version : versions.length;
    },
    pickVersion,
    view,
    setView,
    open: (id, version, from) => {
      opener.current = from;
      takeFocus.current = true;
      pickVersion(id, version);
      setActive(id);
    },
    close: () => setActive(null),
    size,
    setSize: (next) => setSizeState(Math.min(MAX_SIZE, Math.max(MIN_SIZE, next))),
    resizing,
    setResizing,
    expanded,
    setExpanded,
    compact,
    covering,
    root,
    panel,
    panelId,
    onRestore,
  };

  return (
    <WorkspaceContext.Provider value={value}>
      <TooltipProvider>
        <div
          ref={root}
          data-slot="artifact-workspace"
          data-open={activeId !== null || undefined}
          data-compact={compact || undefined}
          className={cn("relative isolate min-w-0 overflow-hidden", className)}
          {...props}
        >
          {children}
          <Announcer artifact={artifact} />
        </div>
      </TooltipProvider>
    </WorkspaceContext.Provider>
  );
}

/** Says when the open artifact starts and finishes being written. */
function Announcer({ artifact }: { artifact: Artifact | undefined }) {
  const [message, setMessage] = React.useState("");
  const writing = React.useRef<string | null>(null);
  const { id, title, streaming = false } = artifact ?? {};
  React.useEffect(() => {
    if (id && streaming) {
      writing.current = id;
      setMessage(`Writing ${title}`);
    } else {
      setMessage(id && writing.current === id ? `${title} is ready` : "");
      writing.current = null;
    }
  }, [id, title, streaming]);
  return (
    <span role="status" className="sr-only">
      {message}
    </span>
  );
}

/** The conversation's side. It makes room as the panel opens. */
function ArtifactMain({ className, children, ...props }: React.ComponentProps<"div">) {
  const { activeId, compact, covering, size, resizing } = useWorkspace("ArtifactMain");
  const reduced = useReducedMotionConfig();
  return (
    <motion.div
      initial={false}
      animate={{ marginRight: activeId !== null && !compact ? `${size}%` : "0%" }}
      transition={resizing || reduced ? { duration: 0 } : spring.smooth}
      className="h-full min-w-0"
    >
      <div
        data-slot="artifact-main"
        inert={covering}
        className={cn("h-full min-w-0", className)}
        {...props}
      >
        {children}
      </div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Card                                                                                         */
/* -------------------------------------------------------------------------------------------- */

function countLines(code: string | undefined) {
  return code ? code.replace(/\n$/, "").split("\n").length : 0;
}

function FileIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </svg>
  );
}

type ArtifactCardProps = Omit<React.ComponentProps<"button">, "children"> & {
  /** The artifact's id. */
  artifact: string;
  /** Open this version, from 1, for a card under an older answer. Default the last one. */
  version?: number;
};

/** A card in the conversation that opens the artifact, and closes it again. */
function ArtifactCard({ artifact: id, version, className, onClick, ...props }: ArtifactCardProps) {
  const { artifacts, activeId, versionOf, open, close, panelId } = useWorkspace("ArtifactCard");
  const artifact = artifacts.find((each) => each.id === id);
  if (!artifact) return null;
  const last = artifact.versions.length;
  const number = Math.min(version ?? last, last);
  const writing = Boolean(artifact.streaming) && number === last;
  const current = activeId === id && versionOf(artifact) === number;
  const lines = countLines(artifact.versions[number - 1]?.code);

  return (
    <button
      type="button"
      data-slot="artifact-card"
      data-artifact={id}
      data-active={current || undefined}
      aria-expanded={current}
      aria-controls={current ? panelId : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (current) close();
        else open(id, version ?? null, event.currentTarget);
      }}
      className={cn(
        "group flex w-full max-w-sm cursor-pointer items-center gap-3 rounded-xl border bg-surface p-2.5 text-left text-sm outline-none",
        "[transition:background-color_var(--duration-fast),border-color_var(--duration-fast),scale_var(--duration-slow)_var(--ease-spring)]",
        "hover:border-foreground/20 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.985] motion-reduce:active:scale-100 data-active:border-primary/60 data-active:bg-primary/5",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors duration-(--duration-fast) group-data-active:bg-primary/15 group-data-active:text-primary [&_svg]:size-5"
      >
        {artifact.icon ?? <FileIcon />}
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate font-medium">{artifact.title}</span>{" "}
        <span
          className={cn(
            "truncate text-xs text-muted-foreground tabular-nums",
            writing && "animate-pulse motion-reduce:animate-none",
          )}
        >
          {writing
            ? `Writing… ${lines > 0 ? `${lines} ${lines === 1 ? "line" : "lines"}` : ""}`
            : [artifact.description, last > 1 && `Version ${number}`].filter(Boolean).join(" · ") ||
              "Open"}
        </span>
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mr-1 size-4 shrink-0 text-muted-foreground [transition:translate_var(--duration-slow)_var(--ease-spring)] group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
      >
        <path d="m6 4 4 4-4 4" />
      </svg>
    </button>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Panel                                                                                        */
/* -------------------------------------------------------------------------------------------- */

const icons = {
  download: "M12 4v11m0 0 4-4m-4 4-4-4M5 20h14",
  expand: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7",
  shrink: "M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7",
  close: "M18 6 6 18M6 6l12 12",
  back: "m15 18-6-6 6-6",
  forward: "m9 18 6-6-6-6",
};

type IconButtonProps = Omit<React.ComponentProps<"button">, "children"> & {
  label: string;
  icon: keyof typeof icons;
};

function IconButton({ label, icon, className, ...props }: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-[background-color,color,opacity] duration-(--duration-fast)",
            "hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35",
            className,
          )}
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
            <path d={icons[icon]} />
          </svg>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

function save(code: string, filename: string) {
  const url = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type ArtifactPanelProps = {
  /** Your own buttons, such as Publish, at the start of the header's. */
  actions?: React.ReactNode;
  className?: string;
};

/** The panel itself. Put it after ArtifactMain. */
function ArtifactPanel({ actions, className }: ArtifactPanelProps) {
  const { artifacts, activeId } = useWorkspace("ArtifactPanel");
  const artifact = artifacts.find(({ id }) => id === activeId);
  return (
    <AnimatePresence initial={false}>
      {artifact && (
        <PanelFrame key="panel" artifact={artifact} actions={actions} className={className} />
      )}
    </AnimatePresence>
  );
}

function PanelFrame({ artifact, actions, className }: ArtifactPanelProps & { artifact: Artifact }) {
  const workspace = useWorkspace("ArtifactPanel");
  const { size, resizing, covering, compact, expanded, setExpanded, close, panel, panelId } =
    workspace;
  const reduced = useReducedMotionConfig();
  const titleId = React.useId();
  const number = workspace.versionOf(artifact);
  const code = artifact.versions[number - 1]?.code;

  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { x: "100%" }}
      animate={{ x: 0, opacity: 1, width: covering ? "100%" : `${size}%` }}
      exit={{
        ...(reduced ? { opacity: 0 } : { x: "100%" }),
        transition: { duration: duration.base, ease: ease.smooth },
      }}
      transition={resizing || reduced ? { duration: 0 } : spring.smooth}
      style={{ width: covering ? "100%" : `${size}%` }}
      className="absolute inset-y-0 right-0 z-10"
    >
      <aside
        ref={panel}
        id={panelId}
        tabIndex={-1}
        data-slot="artifact-panel"
        aria-labelledby={titleId}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          event.stopPropagation();
          if (expanded && !compact) setExpanded(false);
          else close();
        }}
        className={cn(
          "flex size-full min-w-0 flex-col overflow-hidden bg-surface text-surface-foreground outline-none",
          !covering && "border-l",
          className,
        )}
      >
        <header className="flex items-center gap-2 py-2 pr-2 pl-4">
          <div className="grid min-w-0 flex-1">
            <h2 id={titleId} className="truncate text-sm font-medium">
              {artifact.title}
            </h2>
            {artifact.description && (
              <p className="truncate text-xs text-muted-foreground">{artifact.description}</p>
            )}
          </div>
          {actions}
          <div className="flex shrink-0">
            {artifact.filename && (
              <IconButton
                label="Download"
                icon="download"
                disabled={!code || artifact.streaming}
                onClick={() => save(code ?? "", artifact.filename ?? "")}
              />
            )}
            {!compact && (
              <IconButton
                label={expanded ? "Show the chat" : "Fill the space"}
                icon={expanded ? "shrink" : "expand"}
                onClick={() => setExpanded(!expanded)}
              />
            )}
            <IconButton label="Close" icon="close" onClick={close} />
          </div>
        </header>
        <PanelBody artifact={artifact} number={number} />
      </aside>
      {!covering && <ResizeHandle />}
    </motion.div>
  );
}

function PanelBody({ artifact, number }: { artifact: Artifact; number: number }) {
  const { view: chosen, setView, pickVersion, onRestore } = useWorkspace("ArtifactPanel");
  const total = artifact.versions.length;
  const version = artifact.versions[number - 1];
  const old = number < total;
  const writing = Boolean(artifact.streaming) && !old;
  const hasPreview = version?.preview != null;
  const hasCode = version?.code != null;
  const view: View =
    hasPreview && hasCode
      ? (chosen ?? (writing ? "code" : "preview"))
      : hasPreview
        ? "preview"
        : "code";

  return (
    <Tabs
      value={view}
      onValueChange={(next) => setView(next as View)}
      className="min-h-0 flex-1 gap-0"
    >
      {/* Only the line when there's nothing to put above it: one version, with just a preview. */}
      <div
        data-slot="artifact-toolbar"
        className="flex min-h-11 flex-wrap items-center gap-x-2 border-b px-2 pb-2 data-empty:min-h-0 data-empty:p-0"
        data-empty={(!hasCode && !writing && total === 1) || undefined}
      >
        {hasPreview && hasCode && (
          <TabsList variant="pills" size="sm" aria-label="View">
            <TabsTrigger value="preview" className="h-7! px-2.5">
              Preview
            </TabsTrigger>
            <TabsTrigger value="code" className="h-7! px-2.5">
              Code
            </TabsTrigger>
          </TabsList>
        )}
        {writing && (
          <span className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
            <span className="size-1.5 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
            Writing…
          </span>
        )}
        <span className="ml-auto flex items-center">
          {total > 1 && (
            // biome-ignore lint/a11y/useSemanticElements: a fieldset would be a form's
            <span role="group" aria-label="Version" className="flex items-center">
              <IconButton
                label="Older version"
                icon="back"
                disabled={number <= 1}
                onClick={() => pickVersion(artifact.id, number - 1)}
              />
              <span
                aria-live="polite"
                className="min-w-12 text-center text-xs text-muted-foreground tabular-nums"
              >
                <span className="sr-only">Version </span>
                {number} of {total}
              </span>
              <IconButton
                label="Newer version"
                icon="forward"
                disabled={!old}
                onClick={() => pickVersion(artifact.id, number + 1)}
              />
            </span>
          )}
          {hasCode && <CopyButton value={version?.code ?? ""} showLabel disabled={writing} />}
        </span>
      </div>
      <AnimatePresence initial={false}>
        {old && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.smooth }}
            className="shrink-0 overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-2 border-b bg-muted/50 py-1.5 pr-2 pl-4 text-xs text-muted-foreground">
              <span className="mr-auto">An older version</span>
              <Button size="sm" variant="ghost" onClick={() => pickVersion(artifact.id, null)}>
                See the latest
              </Button>
              {onRestore && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onRestore(artifact, number);
                    pickVersion(artifact.id, null);
                  }}
                >
                  Restore
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {hasPreview && (
        // It stays in place while the code is open, so a page in it doesn't start over.
        <TabsContent
          value="preview"
          forceMount
          className="min-h-0 overflow-auto rounded-none data-[state=inactive]:hidden"
        >
          <React.Fragment key={`${artifact.id}-${number}`}>{version.preview}</React.Fragment>
        </TabsContent>
      )}
      {hasCode && (
        <TabsContent value="code" className="min-h-0 rounded-none">
          <CodeView
            key={`${artifact.id}-${number}`}
            code={version.code ?? ""}
            lang={artifact.lang}
            writing={writing}
          />
        </TabsContent>
      )}
    </Tabs>
  );
}

function CodeView({
  code,
  lang = "text",
  writing,
}: {
  code: string;
  lang?: string;
  writing: boolean;
}) {
  const scroller = React.useRef<HTMLDivElement>(null);
  const following = React.useRef(true);
  const lastTop = React.useRef(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: follows the code as it grows
  React.useEffect(() => {
    const element = scroller.current;
    if (!element || !writing) return;
    // Scrolled up since the last line came in, even if nothing has reported it yet.
    if (element.scrollTop < lastTop.current - 1) following.current = false;
    if (following.current) element.scrollTop = element.scrollHeight;
    lastTop.current = element.scrollTop;
  }, [code, writing]);

  return (
    <div
      ref={scroller}
      data-slot="artifact-code"
      onScroll={(event) => {
        const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
        following.current = scrollHeight - scrollTop - clientHeight < 24;
        lastTop.current = scrollTop;
      }}
      className="h-full overflow-y-auto"
    >
      {/* Plain while it's written; the colours fade in at the end instead of flickering. */}
      <CodeBlock
        code={code}
        lang={writing ? "text" : lang}
        hideHeader
        showLineNumbers
        className="min-h-full rounded-none border-0 bg-transparent"
      />
    </div>
  );
}

function ResizeHandle() {
  const { size, setSize, setResizing, root, panelId } = useWorkspace("ArtifactPanel");
  const initial = React.useRef(size);
  const drag = React.useRef<number | null>(null);
  const stop = () => {
    drag.current = null;
    setResizing(false);
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: an hr can't be dragged
    <div
      role="separator"
      tabIndex={0}
      aria-label="Resize the panel"
      aria-orientation="vertical"
      aria-controls={panelId}
      aria-valuenow={Math.round(size)}
      aria-valuemin={MIN_SIZE}
      aria-valuemax={MAX_SIZE}
      data-slot="artifact-handle"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        // Where on the handle it was taken, so the edge doesn't jump to the pointer.
        const edge = event.currentTarget.parentElement?.getBoundingClientRect().left ?? 0;
        drag.current = event.clientX - edge;
        setResizing(true);
      }}
      onPointerMove={(event) => {
        const box = root.current?.getBoundingClientRect();
        if (drag.current === null || !box?.width) return;
        setSize(((box.right - (event.clientX - drag.current)) / box.width) * 100);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onDoubleClick={() => setSize(initial.current)}
      onKeyDown={(event) => {
        const next = {
          ArrowLeft: size + 5,
          ArrowRight: size - 5,
          Home: MIN_SIZE,
          End: MAX_SIZE,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        setSize(next);
      }}
      className={cn(
        "group absolute inset-y-0 -left-1.5 flex w-3 cursor-col-resize touch-none items-center justify-center outline-none",
        "before:absolute before:inset-y-0 before:left-1.5 before:w-0.5 before:-translate-x-1/2 before:bg-ring before:opacity-0 before:transition-opacity before:duration-(--duration-fast) hover:before:opacity-100 focus-visible:before:opacity-100 active:before:opacity-100",
      )}
    >
      <span
        aria-hidden="true"
        className="relative h-8 w-1.5 rounded-full border bg-surface [transition:height_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-fast)] group-hover:h-10 group-hover:border-ring group-hover:bg-ring group-focus-visible:border-ring group-focus-visible:bg-ring group-active:bg-ring"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Frame                                                                                        */
/* -------------------------------------------------------------------------------------------- */

type ArtifactFrameProps = Omit<React.ComponentProps<"iframe">, "src" | "srcDoc" | "sandbox"> & {
  /** A whole HTML page, styles and scripts included. */
  html: string;
  /** Names the frame for screen readers. */
  title: string;
};

/**
 * Runs a page written by a model, shut away from yours: its scripts run, but with no access to
 * your site, cookies or storage, and no pop-ups, downloads or moving the whole tab elsewhere.
 * It can still load things from the web, so add a Content-Security-Policy to `html` to stop that.
 */
function ArtifactFrame({ html, title, className, ...props }: ArtifactFrameProps) {
  return (
    <iframe
      {...props}
      data-slot="artifact-frame"
      title={title}
      srcDoc={html}
      // Never add allow-same-origin: with scripts, it would undo all of the above.
      sandbox="allow-scripts"
      className={cn("block size-full border-0 bg-white", className)}
    />
  );
}

export {
  type Artifact,
  ArtifactCard,
  type ArtifactCardProps,
  ArtifactFrame,
  type ArtifactFrameProps,
  ArtifactMain,
  ArtifactPanel,
  type ArtifactPanelProps,
  type ArtifactVersion,
  ArtifactWorkspace,
  type ArtifactWorkspaceProps,
};
