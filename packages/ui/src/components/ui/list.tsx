"use client";

import { AnimatePresence, motion, type PanInfo, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { flushSync } from "react-dom";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A list whose items animate in and out. New items grow into place, removed ones collapse
 * away, and when the order changes the others glide to their new spots.
 *
 *   <List>
 *     {todos.map((todo) => (
 *       <ListItem key={todo.id} onDismiss={() => remove(todo.id)}>…</ListItem>
 *     ))}
 *   </List>
 *
 * Give every item a stable `key` (an id, not the index), so the list knows which one left.
 * With `onDismiss`, an item can be swiped sideways to remove it; keep a button for the same
 * action too, as swiping isn't available to everyone.
 *
 * For a feed that keeps moving, such as recent orders on a landing page, use <ListFeed>. It
 * shows a few of its items, and every few seconds another arrives on top:
 *
 *   <ListFeed max={4} interval={2}>
 *     {orders.map((order) => <ListItem key={order.id} effect="pop">…</ListItem>)}
 *   </ListFeed>
 */

type ListProps = React.ComponentProps<"ul"> & {
  /** Animate the items that are there on first render too, one after another. */
  animateOnMount?: boolean;
};

const ListMountContext = React.createContext({ stagger: false });

function List({ className, animateOnMount = false, children, ...props }: ListProps) {
  return (
    <ListMountContext.Provider value={{ stagger: animateOnMount }}>
      <ul data-slot="list" className={cn("flex flex-col", className)} {...props}>
        <AnimatePresence initial={animateOnMount}>{children}</AnimatePresence>
      </ul>
    </ListMountContext.Provider>
  );
}

type ListItemProps = Omit<
  React.ComponentProps<typeof motion.li>,
  "layout" | "initial" | "animate" | "exit" | "children"
> & {
  children?: React.ReactNode;
  /** Classes for the item's content box. `className` styles the outer `<li>`. */
  contentClassName?: string;
  /** How it comes in: "grow" makes room for it, "pop" also springs it up in size. Default "grow". */
  effect?: "grow" | "pop";
  /** Called when the item is swiped away. Enables swiping. */
  onDismiss?: () => void;
  /** Position in the list, for the staggered entrance with `animateOnMount`. */
  index?: number;
};

const SWIPE_FRACTION = 0.4;

function ListItem({
  className,
  contentClassName,
  effect = "grow",
  onDismiss,
  index = 0,
  children,
  ...props
}: ListItemProps) {
  const { stagger } = React.useContext(ListMountContext);
  const pop = effect === "pop";
  const delay = stagger ? Math.min(index, 10) * 0.04 : 0;
  const [swipedTo, setSwipedTo] = React.useState(0);
  const content = React.useRef<HTMLDivElement>(null);

  const endSwipe = (_: PointerEvent, info: PanInfo) => {
    const width = content.current?.offsetWidth ?? 1;
    const fast = Math.abs(info.velocity.x) > 600 && Math.abs(info.offset.x) > 24;
    if (Math.abs(info.offset.x) > width * SWIPE_FRACTION || fast) {
      // Record the direction before the parent removes us, so the exit keeps going that way.
      flushSync(() => setSwipedTo(Math.sign(info.offset.x)));
      onDismiss?.();
    }
  };

  return (
    <motion.li
      data-slot="list-item"
      layout="position"
      initial={{ opacity: 0, height: 0 }}
      animate={{
        opacity: 1,
        height: "auto",
        transition: {
          height: spring.smooth,
          opacity: { duration: duration.base, ease: ease.smooth },
          delay,
        },
      }}
      exit={{
        opacity: 0,
        height: 0,
        transition: {
          height: { duration: duration.base, ease: ease.smooth, delay: swipedTo ? 0.08 : 0 },
          opacity: { duration: duration.fast, ease: ease.smooth },
        },
      }}
      transition={spring.smooth}
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <motion.div
        ref={content}
        drag={onDismiss ? "x" : false}
        dragDirectionLock
        dragSnapToOrigin={!swipedTo}
        onDragEnd={onDismiss ? endSwipe : undefined}
        initial={pop ? { scale: 0.7 } : undefined}
        animate={
          swipedTo
            ? {
                x: `${swipedTo * 100}%`,
                transition: { duration: duration.base, ease: ease.smooth },
              }
            : pop
              ? { scale: 1, transition: { ...spring.snappy, delay } }
              : undefined
        }
        style={onDismiss ? { touchAction: "pan-y" } : undefined}
        className={cn(onDismiss && "cursor-grab active:cursor-grabbing", contentClassName)}
      >
        {children}
      </motion.div>
    </motion.li>
  );
}

type ListFeedProps = Omit<ListProps, "animateOnMount"> & {
  /** The feed's <ListItem>s, the newest first. Each needs a `key`. */
  children: React.ReactNode;
  /** How many show at once. Default 4. If they all fit, nothing moves. */
  max?: number;
  /** Seconds between arrivals. Default 2. */
  interval?: number;
  /** Holds it still, for a pause button. */
  paused?: boolean;
};

/**
 * A list that keeps moving: another item arrives on top as the oldest leaves, round and
 * round. It waits while the pointer or the focus is in it, and while nobody can see it. With
 * reduced motion it stays still.
 */
function ListFeed({
  children,
  max = 4,
  interval = 2,
  paused = false,
  onPointerEnter,
  onPointerLeave,
  ...props
}: ListFeedProps) {
  const reduced = useReducedMotionConfig();
  const list = React.useRef<HTMLUListElement>(null);
  const hovered = React.useRef(false);
  const [arrived, setArrived] = React.useState(0);
  const items = React.Children.toArray(children).filter((item) => React.isValidElement(item));
  const moving = !paused && !reduced && items.length > max;

  React.useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => {
      const element = list.current;
      if (!element || hovered.current || element.contains(document.activeElement)) return;
      const { top, bottom } = element.getBoundingClientRect();
      // Animations stop in a hidden tab, so items would pile up there.
      if (document.hidden || bottom < 0 || top > window.innerHeight) return;
      setArrived((count) => count + 1);
    }, interval * 1000);
    return () => clearInterval(timer);
  }, [moving, interval]);

  return (
    <List
      ref={list}
      data-feed=""
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        // A tap would otherwise leave it waiting until the next one elsewhere.
        hovered.current = event.pointerType !== "touch";
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        hovered.current = false;
      }}
      {...props}
    >
      {Array.from({ length: Math.min(max, items.length) }, (_, place) => {
        // Counts down as items arrive, so each turn of an item has a key of its own.
        const turn = items.length > max ? place - arrived : place;
        const item = items[((turn % items.length) + items.length) % items.length];
        return item && React.cloneElement(item, { key: turn });
      })}
    </List>
  );
}

export { List, ListFeed, type ListFeedProps, ListItem, type ListItemProps, type ListProps };
