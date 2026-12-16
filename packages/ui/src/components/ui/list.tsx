"use client";

import { AnimatePresence, motion, type PanInfo } from "motion/react";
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
  /** Called when the item is swiped away. Enables swiping. */
  onDismiss?: () => void;
  /** Position in the list, for the staggered entrance with `animateOnMount`. */
  index?: number;
};

const SWIPE_FRACTION = 0.4;

function ListItem({
  className,
  contentClassName,
  onDismiss,
  index = 0,
  children,
  ...props
}: ListItemProps) {
  const { stagger } = React.useContext(ListMountContext);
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
          delay: stagger ? Math.min(index, 10) * 0.04 : 0,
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
        animate={
          swipedTo
            ? {
                x: `${swipedTo * 100}%`,
                transition: { duration: duration.base, ease: ease.smooth },
              }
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

export { List, ListItem, type ListItemProps, type ListProps };
