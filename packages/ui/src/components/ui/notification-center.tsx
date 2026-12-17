"use client";

import { AnimatePresence, motion, type PanInfo, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Bell } from "@/components/ui/icons/bell";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * An inbox of notifications behind a bell, with an unread count, as in most apps' headers.
 *
 *   <NotificationCenter
 *     notifications={notifications}
 *     onMarkRead={(ids) => markRead(ids)}
 *     onDismiss={(id) => dismiss(id)}
 *     onSelect={(notification) => open(notification)}
 *   />
 *
 * The bell rings and the count rolls when unread notifications arrive. Inside, notifications
 * are grouped by day and split into All and Unread tabs. Choosing one marks it read and calls
 * `onSelect`; its buttons, shown on hover or focus, mark it read or dismiss it, and on touch
 * it can be swiped away. Use `NotificationList` on its own for a full-page inbox. The
 * notifications are yours to keep: the component asks for changes through its callbacks.
 */

type Notification = {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** When it happened, shown as a relative time and used to group by day. */
  time: Date | string | number;
  read?: boolean;
  /** An avatar or icon shown beside it. */
  media?: React.ReactNode;
};

type NotificationListProps = Omit<React.ComponentProps<"div">, "onSelect" | "title"> & {
  notifications: Notification[];
  onMarkRead?: (ids: string[]) => void;
  onDismiss?: (id: string) => void;
  onSelect?: (notification: Notification) => void;
  /** The heading over the list. Default "Notifications". */
  title?: React.ReactNode;
  /** Shown when there's nothing to list. */
  emptyText?: React.ReactNode;
  locale?: string;
};

/** The time, refreshed every 30 seconds, so relative times stay current. */
let clock = 0;
function readClock() {
  // Read the clock again only when the cached time is stale, so renders agree on it.
  if (Date.now() - clock >= 30_000) clock = Date.now();
  return clock;
}

/** The current time, or null while rendering on the server and hydrating. */
function useNow() {
  return React.useSyncExternalStore(
    (onChange) => {
      const timer = setInterval(onChange, 30_000);
      return () => clearInterval(timer);
    },
    readClock,
    () => null,
  );
}

function startOfDay(time: number) {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function relativeTime(time: number, now: number, locale?: string) {
  const minutes = Math.round((time - now) / 60_000);
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  if (Math.abs(minutes) < 1) return format.format(0, "second");
  if (Math.abs(minutes) < 60) return format.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return format.format(hours, "hour");
  return format.format(Math.round(hours / 24), "day");
}

/** Groups notifications by day, newest first: Today, Yesterday, then dates. */
function groupByDay(notifications: Notification[], now: number | null, locale?: string) {
  const sorted = [...notifications].sort(
    (a, b) => new Date(b.time).getTime() - new Date(a.time).getTime(),
  );
  if (now === null) return [{ key: "all", label: null, items: sorted }];
  const today = startOfDay(now);
  const names = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const dates = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric" });
  const groups: { key: string; label: string | null; items: Notification[] }[] = [];
  for (const notification of sorted) {
    const day = startOfDay(new Date(notification.time).getTime());
    const daysAgo = Math.round((today - day) / 86_400_000);
    const label = daysAgo <= 1 ? names.format(-daysAgo, "day") : dates.format(day);
    const group = groups.at(-1);
    if (group?.key === String(day)) group.items.push(notification);
    else
      groups.push({
        key: String(day),
        label: label.charAt(0).toUpperCase() + label.slice(1),
        items: [notification],
      });
  }
  return groups;
}

function Glyph({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4", className)}
    >
      <path d={d} />
    </svg>
  );
}

function NotificationList({
  notifications,
  onMarkRead,
  onDismiss,
  onSelect,
  title = "Notifications",
  emptyText = "You're all caught up.",
  locale,
  className,
  ...props
}: NotificationListProps) {
  const now = useNow();
  const [tab, setTab] = React.useState("all");
  const unread = notifications.filter((notification) => !notification.read);

  const list = (items: Notification[]) => {
    const groups = groupByDay(items, now, locale);
    return (
      <div
        // Inside the bell's popover, fit the space left on screen, below the header and tabs.
        className="max-h-[min(28rem,70vh,calc(var(--radix-popover-content-available-height,100vh)-6.5rem))] overflow-y-auto overscroll-contain"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {items.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1, transition: spring.smooth }}
              className="grid justify-items-center gap-2 px-6 py-12 text-center text-sm text-muted-foreground"
            >
              <span className="grid size-10 place-items-center rounded-full bg-muted text-foreground">
                <Glyph d="M18 6 7 17l-5-5M22 10l-7.5 7.5L13 16" />
              </span>
              {emptyText}
            </motion.div>
          ) : (
            groups.map((group) => (
              <motion.section
                key={group.key}
                layout="position"
                aria-label={group.label ?? undefined}
              >
                {group.label && (
                  <h3 className="sticky top-0 z-10 bg-surface/95 px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground backdrop-blur-sm">
                    {group.label}
                  </h3>
                )}
                <ul className="grid">
                  <AnimatePresence initial={false}>
                    {group.items.map((notification) => (
                      <NotificationRow
                        key={notification.id}
                        notification={notification}
                        now={now}
                        locale={locale}
                        onMarkRead={onMarkRead}
                        onDismiss={onDismiss}
                        onSelect={onSelect}
                      />
                    ))}
                  </AnimatePresence>
                </ul>
              </motion.section>
            ))
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div data-slot="notification-list" className={cn("grid", className)} {...props}>
      <div className="flex items-center justify-between gap-4 px-4 pt-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <button
          type="button"
          disabled={unread.length === 0 || !onMarkRead}
          onClick={() => onMarkRead?.(unread.map((notification) => notification.id))}
          className="rounded-sm text-xs font-medium text-primary outline-none transition-opacity duration-(--duration-fast) hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
        >
          Mark all as read
        </button>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full justify-start border-b px-2">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="unread">
            Unread
            {unread.length > 0 && (
              <span className="ml-0.5 rounded-full bg-primary/12 px-1.5 text-[0.6875rem] font-semibold text-primary tabular-nums">
                <NumberTicker value={unread.length} />
              </span>
            )}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="mt-0">
          {list(notifications)}
        </TabsContent>
        <TabsContent value="unread" className="mt-0">
          {list(unread)}
        </TabsContent>
      </Tabs>
    </div>
  );
}

const SWIPE = 96;

function NotificationRow({
  notification,
  now,
  locale,
  onMarkRead,
  onDismiss,
  onSelect,
}: {
  notification: Notification;
  now: number | null;
  locale?: string;
  onMarkRead?: (ids: string[]) => void;
  onDismiss?: (id: string) => void;
  onSelect?: (notification: Notification) => void;
}) {
  const reduced = useReducedMotionConfig();
  const [direction, setDirection] = React.useState(1);
  const time = new Date(notification.time);
  const unread = !notification.read;

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (!onDismiss) return;
    if (Math.abs(info.offset.x) > SWIPE || Math.abs(info.velocity.x) > 600) {
      setDirection(Math.sign(info.offset.x) || 1);
      onDismiss(notification.id);
    }
  };

  return (
    <motion.li
      layout={!reduced}
      data-slot="notification"
      data-unread={unread || undefined}
      initial={reduced ? false : { opacity: 0, height: 0 }}
      animate={{
        opacity: 1,
        height: "auto",
        transition: { ...spring.smooth, opacity: { duration: duration.base } },
      }}
      exit={
        reduced
          ? { opacity: 0 }
          : {
              opacity: 0,
              x: `${direction * 100}%`,
              height: 0,
              transition: {
                duration: duration.base,
                ease: ease.smooth,
                height: { delay: 0.1, duration: duration.base },
              },
            }
      }
      className="relative overflow-hidden"
    >
      <motion.div
        drag={onDismiss && !reduced ? "x" : false}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.6}
        dragSnapToOrigin
        onDragEnd={onDragEnd}
        className="group/notification relative flex touch-pan-y gap-3 bg-surface px-4 py-3 transition-colors duration-(--duration-fast) hover:bg-accent/50 has-[[data-slot=notification-open]:focus-visible]:bg-accent/50"
      >
        <span aria-hidden="true" className="mt-1.5 grid size-2 shrink-0 place-items-center">
          <motion.span
            className="size-2 rounded-full bg-primary"
            initial={false}
            animate={{ scale: unread ? 1 : 0, opacity: unread ? 1 : 0 }}
            transition={spring.bouncy}
          />
        </span>
        {notification.media && (
          <span className="shrink-0 [&_svg]:size-4" aria-hidden="true">
            {notification.media}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <button
            type="button"
            data-slot="notification-open"
            onClick={() => {
              if (unread) onMarkRead?.([notification.id]);
              onSelect?.(notification);
            }}
            className={cn(
              "text-left text-sm outline-none after:absolute after:inset-0 after:content-['']",
              unread ? "font-medium text-foreground" : "text-muted-foreground",
            )}
          >
            {notification.title}
            {unread && <span className="sr-only"> (unread)</span>}
          </button>
          {notification.description && (
            <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
              {notification.description}
            </p>
          )}
          <time
            // The exact time differs between the server's render and the browser's.
            suppressHydrationWarning
            dateTime={time.toISOString()}
            className="mt-1 block text-xs text-muted-foreground"
          >
            {now === null ? " " : relativeTime(time.getTime(), now, locale)}
          </time>
        </div>
        <div
          className={cn(
            "relative z-10 flex items-start gap-0.5 opacity-0 transition-opacity duration-(--duration-fast)",
            "group-hover/notification:opacity-100 group-focus-within/notification:opacity-100 pointer-coarse:opacity-100",
          )}
        >
          {unread && onMarkRead && (
            <button
              type="button"
              aria-label="Mark as read"
              title="Mark as read"
              onClick={() => onMarkRead([notification.id])}
              className="grid size-7 place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Glyph d="M20 6 9 17l-5-5" className="size-3.5" />
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              aria-label="Dismiss"
              title="Dismiss"
              onClick={() => onDismiss(notification.id)}
              className="grid size-7 place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Glyph d="M18 6 6 18M6 6l12 12" className="size-3.5" />
            </button>
          )}
        </div>
      </motion.div>
    </motion.li>
  );
}

type NotificationCenterProps = NotificationListProps & {
  /** Names the bell button. Default "Notifications". */
  label?: string;
  /** Classes for the bell button. */
  triggerClassName?: string;
  align?: "start" | "center" | "end";
};

function NotificationCenter({
  label = "Notifications",
  triggerClassName,
  align = "end",
  className,
  ...props
}: NotificationCenterProps) {
  const reduced = useReducedMotionConfig();
  const unread = props.notifications.filter((notification) => !notification.read).length;

  // Ring the bell for a moment whenever the unread count goes up.
  const [ringing, setRinging] = React.useState(false);
  const previous = React.useRef(unread);
  React.useEffect(() => {
    const grew = unread > previous.current;
    previous.current = unread;
    if (!grew || reduced) return;
    setRinging(true);
    const timer = setTimeout(() => setRinging(false), 900);
    return () => clearTimeout(timer);
  }, [unread, reduced]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="notification-center-trigger"
          aria-label={unread > 0 ? `${label}, ${unread} unread` : label}
          className={cn(
            "relative inline-grid size-9 place-items-center rounded-md text-foreground outline-none",
            "transition-colors duration-(--duration-fast) hover:bg-accent data-[state=open]:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
            triggerClassName,
          )}
        >
          <Bell animation="ring" animate={ringing} size={18} />
          <AnimatePresence>
            {unread > 0 && (
              <motion.span
                aria-hidden="true"
                data-slot="notification-count"
                initial={reduced ? false : { scale: 0 }}
                animate={{ scale: 1, transition: spring.bouncy }}
                exit={{ scale: 0, transition: { duration: duration.fast } }}
                className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] leading-none font-semibold text-primary-foreground ring-2 ring-background"
              >
                {unread > 99 ? "99+" : <NumberTicker value={unread} />}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </PopoverTrigger>
      <PopoverContent align={align} className="w-[min(24rem,calc(100vw-1rem))] overflow-hidden p-0">
        <NotificationList className={className} {...props} />
      </PopoverContent>
    </Popover>
  );
}

export {
  type Notification,
  NotificationCenter,
  type NotificationCenterProps,
  NotificationList,
  type NotificationListProps,
};
