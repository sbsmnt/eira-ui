"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The top of a page: where you are, what this is, and what you can do with it.
 *
 *   <PageHeader
 *     breadcrumb={<Breadcrumb>…</Breadcrumb>}
 *     title="Spring catalogue"
 *     badge={<Badge>Draft</Badge>}
 *     description="48 products, edited two hours ago."
 *     actions={<><Button variant="outline">Share</Button><Button>Publish</Button></>}
 *     sticky
 *   />
 *
 * With `sticky`, a slim bar with the title and the actions slides in once the title has
 * scrolled away. Put the header directly inside the element that holds the whole page, as
 * the bar stays only as long as that does. If your site has a fixed bar of its own, give its
 * height as `stickyTop`. The actions are drawn a second time in the slim bar, or pass
 * `stickyActions` to keep only the main one there.
 *
 * Tabs, filters or figures go inside, as children, and sit below the title.
 */

type PageHeaderProps = Omit<React.ComponentProps<"header">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Above the title: a breadcrumb, or a link back. */
  breadcrumb?: React.ReactNode;
  /** Before the title: an icon, a logo or an avatar. */
  media?: React.ReactNode;
  /** After the title, such as a status. */
  badge?: React.ReactNode;
  /** Buttons, on the right. Below the title where it's narrow. */
  actions?: React.ReactNode;
  /** The title's heading level. Default h1, as there's one per page. */
  titleAs?: "h1" | "h2" | "h3";
  /** Keep a slim bar at the top once the title has scrolled away. */
  sticky?: boolean;
  /** Where the slim bar stops, in pixels from the top. Default 0. */
  stickyTop?: number;
  /** The actions in the slim bar. Default the same ones. */
  stickyActions?: React.ReactNode;
};

function PageHeader({
  title,
  description,
  breadcrumb,
  media,
  badge,
  actions,
  titleAs: Title = "h1",
  sticky = false,
  stickyTop = 0,
  stickyActions = actions,
  className,
  children,
  ...props
}: PageHeaderProps) {
  const reduced = useReducedMotionConfig();
  const heading = React.useRef<HTMLHeadingElement>(null);
  const bar = React.useRef<HTMLDivElement>(null);
  const [passed, setPassed] = React.useState(false);

  React.useEffect(() => {
    const target = heading.current;
    if (!sticky || !target) {
      setPassed(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || !bar.current) return;
        // Out of sight below the fold doesn't count, only above the bar.
        const above =
          entry.boundingClientRect.bottom <= bar.current.getBoundingClientRect().top + 1;
        setPassed(!entry.isIntersecting && above);
      },
      { rootMargin: `${-stickyTop}px 0px 0px` },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [sticky, stickyTop]);

  return (
    <>
      {sticky && (
        // It takes no room, so nothing moves when the bar comes and goes.
        <div ref={bar} style={{ top: stickyTop }} className="sticky z-20 h-0">
          {/* Clips the bar as it slides out from behind the edge, with room for its shadow. */}
          <div className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden pb-4">
            <AnimatePresence initial={false}>
              {passed && (
                <motion.div
                  data-slot="page-header-bar"
                  initial={{ y: reduced ? 0 : "-110%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: reduced ? 0 : "-110%", opacity: 0 }}
                  transition={{ duration: duration.slow, ease: ease.smooth }}
                  className="pointer-events-auto flex min-h-13 items-center gap-3 border-b bg-background/85 px-4 py-2 shadow-sm backdrop-blur-md"
                >
                  {/* The heading itself is still on the page for screen readers. */}
                  <div aria-hidden="true" className="flex min-w-0 flex-1 items-center gap-2.5">
                    {media && (
                      <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-md [&>*]:size-full [&>svg]:size-5">
                        {media}
                      </span>
                    )}
                    <span className="truncate text-sm font-semibold">{title}</span>
                    {badge && <span className="shrink-0 max-sm:hidden">{badge}</span>}
                  </div>
                  {stickyActions && (
                    <div className="flex shrink-0 items-center gap-2">{stickyActions}</div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
      <header
        data-slot="page-header"
        className={cn("@container grid grid-cols-[minmax(0,1fr)] gap-4", className)}
        {...props}
      >
        {breadcrumb}
        <div className="flex flex-col gap-4 @xl:flex-row @xl:items-start @xl:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            {media && (
              <div
                data-slot="page-header-media"
                className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl [&>*]:size-full [&>svg]:size-6"
              >
                {media}
              </div>
            )}
            <div className="grid min-w-0 gap-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Title
                  ref={heading}
                  className="min-w-0 text-2xl font-semibold tracking-tight text-balance break-words"
                >
                  {title}
                </Title>
                {badge}
              </div>
              {description && (
                <div className="max-w-prose text-sm text-pretty text-muted-foreground">
                  {description}
                </div>
              )}
            </div>
          </div>
          {actions && (
            <div
              data-slot="page-header-actions"
              className="flex shrink-0 flex-wrap items-center gap-2"
            >
              {actions}
            </div>
          )}
        </div>
        {children}
      </header>
    </>
  );
}

export { PageHeader, type PageHeaderProps };
