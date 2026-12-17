"use client";

import { CodeBlock } from "@eira/ui/components/code-block";
import { cn } from "@eira/ui/lib/utils";
import * as React from "react";

type DemoContext = {
  /** Each demo's code on the current page, by its title, read from the showcase at build time. */
  code: Record<string, string>;
  /** Show only this demo, as the page's featured example. */
  only?: string;
  /** Leave this demo out, as it's already featured above. */
  skip?: string;
};

const DemoContext = React.createContext<DemoContext>({ code: {} });

/**
 * Gives the demos inside it their code. A component page renders its showcase twice: once
 * with `only` for the featured example under the title, once with `skip` for the rest.
 */
export function DemoCodeProvider({
  children,
  ...value
}: DemoContext & { children: React.ReactNode }) {
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

/**
 * One example on a component's page: its title and description, the live preview, and right
 * below it the code for that preview, folded to its first lines until opened.
 */
export function Demo({
  title,
  description,
  className,
  wide = false,
  children,
}: {
  title: string;
  description: string;
  /** Classes for the preview area; defaults to a wrapping row. */
  className?: string;
  /** Spans both columns where a page lays demos out in two, like the icons page. */
  wide?: boolean;
  children: React.ReactNode;
}) {
  const { code: codeByTitle, only, skip } = React.useContext(DemoContext);
  if ((only !== undefined && title !== only) || title === skip) return null;
  const code = codeByTitle[title];
  // The featured example sits under the page's own title, so it needs no heading of its own.
  const featured = only !== undefined;

  return (
    <section className={cn("grid min-w-0 content-start gap-4", wide && "xl:col-span-2")}>
      {!featured && (
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p>
        </div>
      )}
      <div className="min-w-0 overflow-hidden rounded-xl border shadow-xs">
        <div
          className={cn(
            "bg-surface p-6 sm:p-10",
            featured && "flex min-h-72 flex-col justify-center sm:min-h-80",
          )}
        >
          <div
            className={cn(
              "flex flex-wrap items-center gap-3",
              featured && "justify-center",
              className,
            )}
          >
            {children}
          </div>
        </div>
        {code && (
          <CodeBlock
            code={code}
            lang="tsx"
            title="Code"
            // Fold long examples to their first lines; short ones show whole.
            maxLines={code.split("\n").length > 10 ? 8 : undefined}
            className="rounded-none border-x-0 border-b-0"
          />
        )}
      </div>
    </section>
  );
}
