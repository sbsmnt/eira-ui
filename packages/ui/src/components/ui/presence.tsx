"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Shows who else is here: their avatars, their pointers, what they're working on and who's
 * typing.
 *
 *   <PresenceAvatars people={people} following={id} onFollow={setId} />
 *   <PresenceArea people={people} cursors={cursors} onCursorMove={send}>
 *     <PresenceFrame person={ana}>…</PresenceFrame>
 *   </PresenceArea>
 *   <TypingIndicator people={typing} />
 *
 * It draws what you give it and leaves the connection to you. `onCursorMove` reports the
 * pointer as fractions of the area, so it lands in the same place on every screen, and no more
 * than every `throttle` ms. Pointers glide between the positions that arrive.
 *
 * Each person has one colour everywhere, worked out from their id unless you give one.
 * People coming and going are announced by PresenceAvatars; pointers are hidden from screen
 * readers, as they'd never stop talking.
 */

type PresencePerson = {
  id: string;
  name: string;
  /** An image URL. Without one, their initials. */
  avatar?: string;
  /** Any CSS colour dark enough for white text. */
  color?: string;
  /** Fades them, such as when they're in another tab. */
  idle?: boolean;
  /** What they're doing, such as "Editing Pricing". */
  activity?: string;
};

type PresenceCursor = {
  /** The person's id. */
  id: string;
  /** From 0 at the left to 1 at the right. */
  x: number;
  /** From 0 at the top to 1 at the bottom. */
  y: number;
  /** A few words beside the pointer. */
  message?: string;
};

/** The person's own colour, or one that's always the same for their id. */
function presenceColor({ id, color }: Pick<PresencePerson, "id" | "color">) {
  if (color) return color;
  let hash = 7;
  for (const char of id) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 100_003;
  // Steps of the golden angle keep similar ids apart.
  return `oklch(0.54 0.17 ${Math.round((hash * 137.508) % 360)})`;
}

/* -------------------------------------------------------------------------------------------- */
/* Avatars                                                                                      */
/* -------------------------------------------------------------------------------------------- */

type AvatarSize = "xs" | "sm" | "md" | "lg";

function Face({ person, size }: { person: PresencePerson; size: AvatarSize }) {
  return (
    <Avatar
      size={size}
      aria-hidden="true"
      className={cn(
        "transition-[opacity,filter] duration-(--duration-slow)",
        person.idle && "opacity-45 grayscale",
      )}
    >
      {person.avatar && <AvatarImage src={person.avatar} alt="" />}
      <AvatarFallback name={person.name} />
    </Avatar>
  );
}

type PresenceAvatarsProps = Omit<React.ComponentProps<"div">, "children"> & {
  people: PresencePerson[];
  /** How many to show before the rest go in a list. Default 4. */
  max?: number;
  size?: AvatarSize;
  /** The id of the person being followed. */
  following?: string | null;
  /** Makes the avatars buttons that follow someone, and stop when pressed again. */
  onFollow?: (id: string | null) => void;
  /** Names the group. Default "Who's here". */
  label?: string;
};

/** Tells screen readers who came and who left. */
function useArrivals(people: PresencePerson[]) {
  const [message, setMessage] = React.useState("");
  const before = React.useRef(people);
  React.useEffect(() => {
    const previous = before.current;
    before.current = people;
    const missing = (from: PresencePerson[], other: PresencePerson[]) =>
      from.filter(({ id }) => !other.some((each) => each.id === id)).map(({ name }) => name);
    const joined = missing(people, previous);
    const left = missing(previous, people);
    if (joined.length === 0 && left.length === 0) return;
    setMessage(
      [
        joined.length > 0 && `${joined.join(", ")} joined.`,
        left.length > 0 && `${left.join(", ")} left.`,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }, [people]);
  return message;
}

const describe = ({ name, activity, idle }: PresencePerson) =>
  [name, activity ?? (idle ? "Away" : null)].filter(Boolean).join(", ");

function PresenceAvatars({
  people,
  max = 4,
  size = "sm",
  following = null,
  onFollow,
  label = "Who's here",
  className,
  ...props
}: PresenceAvatarsProps) {
  const reduced = useReducedMotionConfig();
  const message = useArrivals(people);
  // Whoever is being followed is never hidden among the rest.
  const ordered = [...people].sort(
    (a, b) => Number(b.id === following) - Number(a.id === following),
  );
  const list = people.findIndex(({ id }) => id === following) >= max ? ordered : people;
  const shown = list.slice(0, max);
  const rest = list.slice(max);
  const toggle = (id: string) => onFollow?.(id === following ? null : id);

  return (
    <TooltipProvider>
      {/* biome-ignore lint/a11y/useSemanticElements: a group of people, not form fields */}
      <div
        role="group"
        aria-label={label}
        data-slot="presence-avatars"
        className={cn("flex items-center", className)}
        {...props}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((person) => (
            <motion.div
              key={person.id}
              layout={reduced ? false : "position"}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{
                opacity: 0,
                ...(reduced ? {} : { scale: 0.4 }),
                transition: { duration: duration.fast, ease: ease.smooth },
              }}
              transition={spring.bouncy}
              className="relative -ml-1.5 first:ml-0 hover:z-10 focus-within:z-10"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={describe(person)}
                    aria-pressed={onFollow ? person.id === following : undefined}
                    onClick={() => toggle(person.id)}
                    style={{ "--person": presenceColor(person) } as React.CSSProperties}
                    className={cn(
                      "relative block rounded-full bg-background p-0.5 outline-2 outline-(--person) -outline-offset-2 transition-[outline-width,scale] duration-(--duration-base) ease-(--ease-spring)",
                      "hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50",
                      onFollow ? "cursor-pointer active:scale-95" : "cursor-default",
                      person.id === following && "scale-110 outline-4",
                    )}
                  >
                    <Face person={person} size={size} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <span className="font-medium">{person.name}</span>
                  {(person.activity || person.idle) && (
                    <span className="block opacity-75">{person.activity ?? "Away"}</span>
                  )}
                  {onFollow && (
                    <span className="block opacity-75">
                      {person.id === following ? "Press to stop following" : "Press to follow"}
                    </span>
                  )}
                </TooltipContent>
              </Tooltip>
            </motion.div>
          ))}
        </AnimatePresence>
        {rest.length > 0 && (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`${rest.length} more`}
                className="relative -ml-1.5 cursor-pointer rounded-full bg-background p-0.5 outline-none transition-[scale] duration-(--duration-fast) hover:z-10 hover:scale-110 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Avatar size={size} aria-hidden="true">
                  <AvatarFallback>+{rest.length}</AvatarFallback>
                </Avatar>
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              aria-label={label}
              className="max-h-72 w-64 overflow-y-auto p-1.5"
            >
              <ul>
                {rest.map((person) => {
                  const row = (
                    <>
                      <Face person={person} size="sm" />
                      <span className="grid min-w-0 text-left">
                        <span className="truncate font-medium">{person.name}</span>
                        {(person.activity || person.idle) && (
                          <span className="truncate text-xs text-muted-foreground">
                            {person.activity ?? "Away"}
                          </span>
                        )}
                      </span>
                    </>
                  );
                  return (
                    <li key={person.id}>
                      {onFollow ? (
                        <button
                          type="button"
                          onClick={() => toggle(person.id)}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-md p-1.5 outline-none hover:bg-accent focus-visible:bg-accent"
                        >
                          {row}
                        </button>
                      ) : (
                        <div className="flex items-center gap-2.5 p-1.5">{row}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </PopoverContent>
          </Popover>
        )}
        <span role="status" className="sr-only">
          {message}
        </span>
      </div>
    </TooltipProvider>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Pointers                                                                                     */
/* -------------------------------------------------------------------------------------------- */

type PresenceAreaProps = React.ComponentProps<"div"> & {
  people: PresencePerson[];
  /** Where everyone else's pointer is. Leave someone out to hide theirs. */
  cursors?: PresenceCursor[];
  /** The pointer's place in the area, or null once it leaves. */
  onCursorMove?: (point: { x: number; y: number } | null) => void;
  /** The least time between two calls, in ms. Default 50. */
  throttle?: number;
  /** The id of the person being followed, who gets a frame around the area. */
  following?: string | null;
};

function PresenceArea({
  people,
  cursors = [],
  onCursorMove,
  throttle = 50,
  following = null,
  className,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: PresenceAreaProps) {
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const next = React.useRef<{ x: number; y: number } | null>(null);
  const send = React.useRef(onCursorMove);
  send.current = onCursorMove;
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const report = (point: { x: number; y: number }) => {
    next.current = point;
    if (timer.current !== undefined) return;
    send.current?.(point);
    next.current = null;
    const wait = () => {
      timer.current = setTimeout(() => {
        timer.current = undefined;
        // The last place always arrives, so a pointer never stops short.
        if (!next.current) return;
        send.current?.(next.current);
        next.current = null;
        wait();
      }, throttle);
    };
    wait();
  };

  const leader = people.find(({ id }) => id === following);

  return (
    <div
      data-slot="presence-area"
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (!onCursorMove) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (!box.width || !box.height) return;
        const within = (value: number) => Math.min(1, Math.max(0, value));
        report({
          x: within((event.clientX - box.left) / box.width),
          y: within((event.clientY - box.top) / box.height),
        });
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        clearTimeout(timer.current);
        timer.current = undefined;
        next.current = null;
        onCursorMove?.(null);
      }}
      className={cn("relative", className)}
      {...props}
    >
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[inherit]"
      >
        <AnimatePresence>
          {cursors.map((cursor) => {
            const person = people.find(({ id }) => id === cursor.id);
            return person && <Pointer key={cursor.id} cursor={cursor} person={person} />;
          })}
          {leader && (
            <motion.div
              key="following"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: duration.base }}
              style={{ "--person": presenceColor(leader) } as React.CSSProperties}
              className="absolute inset-0 rounded-[inherit] border-2 border-(--person)"
            >
              <span className="absolute top-0 left-1/2 -translate-x-1/2 rounded-b-md bg-(--person) px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-white">
                Following {leader.name}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** How long a name stays beside a pointer that isn't moving, in ms. */
const NAME_STAYS = 2500;

function Pointer({ cursor, person }: { cursor: PresenceCursor; person: PresencePerson }) {
  const { x, y, message } = cursor;
  const reduced = useReducedMotionConfig();
  const [moving, setMoving] = React.useState(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each move starts the wait again
  React.useEffect(() => {
    setMoving(true);
    const timer = setTimeout(() => setMoving(false), NAME_STAYS);
    return () => clearTimeout(timer);
  }, [x, y]);
  const place = { x: `${x * 100}%`, y: `${y * 100}%` };

  return (
    // As large as the area, so moving it by a share of itself is a share of the area.
    <motion.div
      data-slot="presence-cursor"
      initial={{ ...place, opacity: 0 }}
      animate={{ ...place, opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={
        reduced
          ? { duration: 0 }
          : {
              x: { type: "spring", stiffness: 420, damping: 42 },
              y: { type: "spring", stiffness: 420, damping: 42 },
              opacity: { duration: duration.base },
            }
      }
      style={{ "--person": presenceColor(person) } as React.CSSProperties}
      className="absolute inset-0"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="absolute -top-0.5 -left-0.5 size-5 drop-shadow-sm"
      >
        <path
          d="M2.6 1.7 17.4 7.4c.8.3.8 1.4 0 1.7l-6 2.2-2.3 6c-.3.8-1.4.8-1.7 0L1.6 2.8c-.2-.7.4-1.4 1-1.1Z"
          fill="var(--person)"
          stroke="white"
          strokeWidth={1.25}
          strokeLinejoin="round"
        />
      </svg>
      <AnimatePresence>
        {(moving || message) && (
          <motion.div
            initial={{ opacity: 0, scale: reduced ? 1 : 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: duration.slow } }}
            transition={spring.snappy}
            className={cn(
              "absolute top-4 w-max max-w-52 bg-(--person) px-2 py-1 text-xs text-white shadow-md",
              // Near the right edge there's only room on the other side.
              x > 0.75
                ? "right-full -mr-1 origin-top-right rounded-xl rounded-tr-sm"
                : "left-4 origin-top-left rounded-xl rounded-tl-sm",
            )}
          >
            <span className={cn("block font-medium", message && "text-[0.6875rem] opacity-80")}>
              {person.name}
            </span>
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* What they're working on                                                                      */
/* -------------------------------------------------------------------------------------------- */

type PresenceFrameProps = React.ComponentProps<"div"> & {
  /** Who's in there. Nothing is drawn without one. */
  person?: PresencePerson | null;
};

/** An outline in someone's colour around what they're working on, with their name on it. */
function PresenceFrame({ person, className, children, ...props }: PresenceFrameProps) {
  return (
    <div data-slot="presence-frame" className={cn("relative rounded-md", className)} {...props}>
      {children}
      <AnimatePresence>
        {person && (
          <motion.div
            key={person.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration.base }}
            style={{ "--person": presenceColor(person) } as React.CSSProperties}
            className="pointer-events-none absolute -inset-0.5 z-10 rounded-[inherit] border-2 border-(--person)"
          >
            <span className="absolute right-1 bottom-full max-w-full truncate rounded-t-sm bg-(--person) px-1.5 py-px text-[0.6875rem] font-medium text-white">
              {person.name}
              <span className="sr-only"> is here</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Typing                                                                                       */
/* -------------------------------------------------------------------------------------------- */

type TypingIndicatorProps = Omit<React.ComponentProps<"p">, "children"> & {
  /** Who's typing now. */
  people: Pick<PresencePerson, "id" | "name">[];
};

/** "Ana is typing", "Ana and Tom are typing", "Ana, Tom and 2 others are typing". */
function typingText(names: string[]) {
  const [first, second] = names;
  if (!first) return "";
  if (!second) return `${first} is typing`;
  if (names.length === 2) return `${first} and ${second} are typing`;
  const others = names.length - 2;
  return `${first}, ${second} and ${others} ${others === 1 ? "other" : "others"} are typing`;
}

/** Says who's typing. It keeps its height while nobody is, so nothing jumps. */
function TypingIndicator({ people, className, ...props }: TypingIndicatorProps) {
  const reduced = useReducedMotionConfig();
  const text = typingText(people.map(({ name }) => name));
  return (
    <p
      role="status"
      data-slot="typing-indicator"
      className={cn("flex h-5 items-center text-xs text-muted-foreground", className)}
      {...props}
    >
      <AnimatePresence>
        {text && (
          <motion.span
            key="typing"
            initial={{ opacity: 0, y: reduced ? 0 : 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : 4 }}
            transition={{ duration: duration.fast, ease: ease.smooth }}
            className="flex min-w-0 items-center gap-2"
          >
            <span aria-hidden="true" className="flex gap-0.5">
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  animate={reduced ? { opacity: 0.7 } : { y: [0, -3, 0], opacity: [0.5, 1, 0.5] }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: 1, repeat: Number.POSITIVE_INFINITY, delay: dot * 0.15 }
                  }
                  className="size-1 rounded-full bg-current"
                />
              ))}
            </span>
            <span className="truncate">{text}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </p>
  );
}

export {
  PresenceArea,
  type PresenceAreaProps,
  PresenceAvatars,
  type PresenceAvatarsProps,
  type PresenceCursor,
  PresenceFrame,
  type PresenceFrameProps,
  type PresencePerson,
  presenceColor,
  TypingIndicator,
  type TypingIndicatorProps,
};
