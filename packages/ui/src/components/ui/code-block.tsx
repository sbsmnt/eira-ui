"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import type { BundledLanguage, Highlighter, ThemedToken } from "shiki/bundle/web";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Code with syntax highlighting, a copy button and optional line numbers.
 *
 *   <CodeBlock
 *     code={source}
 *     lang="tsx"
 *     title="button.tsx"
 *     showLineNumbers
 *     highlightLines={[3, 4]}
 *   />
 *
 * Highlighting comes from Shiki with GitHub's light and dark themes, loaded the first time a
 * block needs it and shared by every block on the page. Until it's ready the code shows in
 * plain text with the same layout, then the colours fade in, so nothing jumps. Long code can
 * be folded to `maxLines` with a button that eases it open. Copying swaps the icon for a
 * check that pops in.
 */

const THEMES = { light: "github-light", dark: "github-dark" } as const;

let highlighter: Promise<Highlighter> | null = null;

/** One Shiki highlighter for the page, with each language loaded the first time it's used. */
async function getHighlighter(lang: string) {
  highlighter ??= (async () => {
    const [{ createHighlighter }, { createJavaScriptRegexEngine }] = await Promise.all([
      import("shiki/bundle/web"),
      import("shiki/engine/javascript"),
    ]);
    return createHighlighter({
      themes: Object.values(THEMES),
      langs: [],
      // The JavaScript engine needs no WebAssembly download.
      engine: createJavaScriptRegexEngine(),
    });
  })();
  const instance = await highlighter;
  if (lang !== "text" && !instance.getLoadedLanguages().includes(lang)) {
    try {
      await instance.loadLanguage(lang as BundledLanguage);
    } catch {
      return { instance, lang: "text" };
    }
  }
  return { instance, lang };
}

/** Highlighted tokens for `code`, or null until Shiki is ready (or for plain text). */
function useTokens(code: string, lang: string) {
  const [tokens, setTokens] = React.useState<ThemedToken[][] | null>(null);
  React.useEffect(() => {
    let cancelled = false;
    setTokens(null);
    if (lang === "text") return;
    getHighlighter(lang)
      .then(({ instance, lang: loaded }) => {
        if (cancelled || loaded === "text") return;
        const result = instance.codeToTokens(code, {
          lang: loaded as BundledLanguage,
          themes: THEMES,
          defaultColor: false,
        });
        setTokens(result.tokens);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [code, lang]);
  return tokens;
}

/** Copies text and reports success for a moment afterwards. */
function useCopy(timeout = 1600) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), timeout);
  };
  return { copied, copy };
}

type CodeBlockCopyButtonProps = Omit<React.ComponentProps<"button">, "onClick" | "children"> & {
  value: string;
  onCopy?: () => void;
  /** The button's accessible name before copying, e.g. "Copy message". */
  label?: string;
};

/** The copy button on its own, for code shown somewhere other than a CodeBlock. */
function CodeBlockCopyButton({
  value,
  onCopy,
  label = "Copy code",
  className,
  ...props
}: CodeBlockCopyButtonProps) {
  const { copied, copy } = useCopy();
  return (
    <button
      type="button"
      data-slot="code-block-copy"
      aria-label={copied ? "Copied" : label}
      onClick={async () => {
        await copy(value);
        onCopy?.();
      }}
      className={cn(
        "relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none",
        "transition-[background-color,color,scale] duration-(--duration-fast) hover:bg-foreground/8 hover:text-foreground active:scale-90",
        "focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    >
      {/* Both icons share one grid cell, so the leaving and arriving ones stay centred. */}
      <span className="grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
        <AnimatePresence initial={false}>
          <motion.svg
            key={copied ? "check" : "copy"}
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ scale: 0.4, opacity: 0, rotate: copied ? -45 : 0 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={spring.bouncy}
            className={cn("size-3.5", copied && "text-primary")}
          >
            {copied ? (
              <motion.path
                d="M20 6 9 17l-5-5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: duration.base, ease: ease.smooth }}
              />
            ) : (
              <>
                <rect width="14" height="14" x="8" y="8" rx="2" />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
              </>
            )}
          </motion.svg>
        </AnimatePresence>
      </span>
    </button>
  );
}

type CodeBlockProps = Omit<React.ComponentProps<"div">, "children"> & {
  code: string;
  /** A Shiki language id: "tsx", "bash", "json", "css"… Unknown ones show as plain text. */
  lang?: string;
  /** A file name or caption for the header. Without it the header shows the language. */
  title?: React.ReactNode;
  /** Something for the left of the header, such as a file icon. */
  icon?: React.ReactNode;
  showLineNumbers?: boolean;
  /** Line numbers (from 1) to mark, e.g. the lines a change touches. */
  highlightLines?: number[];
  /** Fold code longer than this many lines behind a "Show all" button. */
  maxLines?: number;
  /** Wrap long lines instead of scrolling sideways. */
  wrap?: boolean;
  /** Hide the header (title and copy button). */
  hideHeader?: boolean;
};

const LINE_HEIGHT = 1.5; // rem, set on each line below

function CodeBlock({
  code,
  lang = "text",
  title,
  icon,
  showLineNumbers = false,
  highlightLines = [],
  maxLines,
  wrap = false,
  hideHeader = false,
  className,
  ...props
}: CodeBlockProps) {
  const source = code.replace(/\n$/, "");
  const tokens = useTokens(source, lang);
  const lines = React.useMemo(() => source.split("\n"), [source]);
  const [expanded, setExpanded] = React.useState(false);
  const foldable = maxLines != null && lines.length > maxLines;
  const folded = foldable && !expanded;
  const highlighted = new Set(highlightLines);
  const contentId = React.useId();
  // The padding of the code area, so the folded height shows exactly `maxLines` lines.
  const foldedHeight = `calc(${(maxLines ?? 0) * LINE_HEIGHT}rem + 1.5rem)`;

  return (
    <div
      data-slot="code-block"
      data-lang={lang}
      className={cn(
        "group/code relative overflow-hidden rounded-lg border bg-muted/50 text-sm text-foreground",
        className,
      )}
      {...props}
    >
      {!hideHeader && (
        <div className="flex h-10 items-center gap-2 border-b bg-muted/60 pr-1.5 pl-3.5 text-xs text-muted-foreground">
          {icon && <span className="flex shrink-0 [&_svg]:size-3.5">{icon}</span>}
          <span className="min-w-0 flex-1 truncate font-mono">{title ?? lang}</span>
          <CodeBlockCopyButton value={source} />
        </div>
      )}
      <motion.div
        id={contentId}
        initial={false}
        animate={{ height: folded ? foldedHeight : "auto" }}
        transition={spring.smooth}
        className="relative overflow-hidden"
      >
        <pre
          className={cn(
            "overflow-x-auto py-3 font-mono text-[0.8125rem]",
            wrap && "break-words whitespace-pre-wrap",
          )}
          // A scrolling region should be reachable by keyboard.
          // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll long lines
          tabIndex={0}
        >
          <code className={cn("grid min-w-max", wrap && "min-w-0")}>
            {lines.map((line, index) => {
              const number = index + 1;
              const lineTokens = tokens?.[index];
              return (
                <span
                  // Lines are positional; the code is re-split whenever it changes.
                  // biome-ignore lint/suspicious/noArrayIndexKey: a line's identity is its position
                  key={index}
                  data-line={number}
                  data-highlighted={highlighted.has(number) || undefined}
                  className={cn(
                    "relative flex h-6 items-center px-4 leading-6",
                    wrap && "h-auto min-h-6 items-start",
                    "data-highlighted:bg-primary/10",
                    "data-highlighted:before:absolute data-highlighted:before:inset-y-0 data-highlighted:before:left-0 data-highlighted:before:w-0.5 data-highlighted:before:bg-primary",
                  )}
                >
                  {showLineNumbers && (
                    <span
                      aria-hidden="true"
                      className="mr-4 inline-block w-6 shrink-0 text-right text-muted-foreground/60 tabular-nums select-none"
                    >
                      {number}
                    </span>
                  )}
                  <span className={cn(wrap && "min-w-0")}>
                    {lineTokens
                      ? lineTokens.map((token, tokenIndex) => (
                          <span
                            // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positional within a line
                            key={tokenIndex}
                            style={token.htmlStyle as React.CSSProperties}
                            className="text-(--shiki-light) transition-colors duration-(--duration-slow) dark:text-(--shiki-dark)"
                          >
                            {token.content}
                          </span>
                        ))
                      : line || " "}
                  </span>
                </span>
              );
            })}
          </code>
        </pre>
        <AnimatePresence>
          {folded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-muted to-transparent"
            />
          )}
        </AnimatePresence>
      </motion.div>
      {foldable && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((open) => !open)}
          className={cn(
            "flex w-full cursor-pointer items-center justify-center gap-1.5 border-t py-2 text-xs font-medium text-muted-foreground outline-none",
            "transition-colors duration-(--duration-fast) hover:bg-foreground/5 hover:text-foreground focus-visible:bg-foreground/5 focus-visible:text-foreground",
          )}
        >
          {expanded ? "Show less" : `Show all ${lines.length} lines`}
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={spring.snappy}
            className="size-3.5"
          >
            <path d="m4 6 4 4 4-4" />
          </motion.svg>
        </button>
      )}
    </div>
  );
}

export {
  CodeBlock,
  CodeBlockCopyButton,
  type CodeBlockCopyButtonProps,
  type CodeBlockProps,
  useTokens,
};
