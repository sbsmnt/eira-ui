"use client";

import {
  type MotionValue,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotionConfig,
} from "motion/react";
import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Marquee } from "@/components/ui/marquee";
import { Rating } from "@/components/ui/rating";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * What people say about you, in four layouts.
 *
 *   <Testimonials
 *     label="What our guests say"
 *     testimonials={[
 *       {
 *         id: "ana",
 *         quote: <>We filled the room <mark>three weeks early</mark>.</>,
 *         name: "Ana Prata",
 *         role: "Owner, Harbour Cinema",
 *         rating: 5,
 *       },
 *     ]}
 *   />
 *
 * "grid" packs cards of any length into columns, "rows" and "wall" scroll past by themselves,
 * and "spotlight" shows one large quote at a time with faces to choose from. Wrap the words that
 * matter in `<mark>` and they're highlighted.
 *
 * Whatever moves stops while the pointer or the focus is on it, and stays still for people who
 * prefer less motion. Only quote real people, who said you could.
 */

type Testimonial = {
  id: string;
  quote: React.ReactNode;
  name: string;
  /** What they do, or where. */
  role?: React.ReactNode;
  /** A picture's address. Their initials are used without one. */
  avatar?: string;
  /** Out of five. */
  rating?: number;
  /** Where they said it. Makes their name a link. */
  href?: string;
};

type TestimonialsProps = Omit<React.ComponentProps<"section">, "children"> & {
  testimonials: Testimonial[];
  /** Names it for screen readers. */
  label: string;
  /** Default "grid". */
  layout?: "grid" | "rows" | "wall" | "spotlight";
  /** For "grid": how many to show before a button for the rest. */
  limit?: number;
  /** For "rows": how many rows. Each goes the other way. Default 2. */
  rows?: number;
  /** For "wall": how tall it is, as a CSS length. Default "32rem". */
  height?: string;
  /** For "rows" and "wall": pixels a second. Default 30. */
  speed?: number;
  /** For "rows" and "wall": stops them, for a pause button of your own. */
  paused?: boolean;
  /** For "spotlight": moves on after this many seconds, until someone chooses. Default never. */
  every?: number;
};

const marks =
  "[&_mark]:rounded-xs [&_mark]:bg-primary/15 [&_mark]:box-decoration-clone [&_mark]:px-0.5 [&_mark]:text-foreground";

function Testimonials({
  testimonials,
  label,
  layout = "grid",
  limit,
  rows = 2,
  height = "32rem",
  speed = 30,
  paused = false,
  every,
  className,
  ...props
}: TestimonialsProps) {
  const shared = { testimonials, label };
  return (
    <section
      aria-label={label}
      data-slot="testimonials"
      data-layout={layout}
      className={cn("w-full min-w-0", className)}
      {...props}
    >
      {layout === "rows" ? (
        <Rows {...shared} rows={rows} speed={speed} paused={paused} />
      ) : layout === "wall" ? (
        <Wall {...shared} height={height} speed={speed} paused={paused} />
      ) : layout === "spotlight" ? (
        <Spotlight testimonials={testimonials} every={every} />
      ) : (
        <Packed testimonials={testimonials} limit={limit} />
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* One card                                                                                     */
/* -------------------------------------------------------------------------------------------- */

type TestimonialCardProps = Omit<React.ComponentProps<"figure">, "children"> & {
  testimonial: Testimonial;
};

/** One of them on its own, for a page that only needs the one. */
function TestimonialCard({ testimonial, className, ...props }: TestimonialCardProps) {
  const { quote, rating } = testimonial;
  return (
    <figure
      data-slot="testimonial"
      className={cn(
        "flex flex-col gap-4 rounded-xl border bg-surface p-5 text-sm text-surface-foreground shadow-xs",
        className,
      )}
      {...props}
    >
      {rating !== undefined && (
        <Rating readOnly label="Rating" value={rating} step={0.5} size="sm" />
      )}
      <blockquote className={cn("leading-relaxed text-pretty", marks)}>{quote}</blockquote>
      <figcaption className="mt-auto flex items-center gap-3">
        <Face testimonial={testimonial} />
        <Who testimonial={testimonial} />
      </figcaption>
    </figure>
  );
}

function Face({ testimonial, size = "md" }: { testimonial: Testimonial; size?: "md" | "lg" }) {
  return (
    // The name is always written next to it.
    <Avatar size={size} aria-hidden="true">
      {testimonial.avatar && <AvatarImage src={testimonial.avatar} alt="" />}
      <AvatarFallback name={testimonial.name} />
    </Avatar>
  );
}

function Who({ testimonial: { name, role, href } }: { testimonial: Testimonial }) {
  return (
    <span className="grid min-w-0">
      {href ? (
        <a
          href={href}
          className="justify-self-start rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {name}
        </a>
      ) : (
        <span className="font-medium">{name}</span>
      )}
      {role && <span className="text-xs text-muted-foreground">{role}</span>}
    </span>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Packed into columns                                                                          */
/* -------------------------------------------------------------------------------------------- */

function Packed({ testimonials, limit }: { testimonials: Testimonial[]; limit?: number }) {
  const reduced = useReducedMotionConfig();
  const [all, setAll] = React.useState(false);
  const list = React.useRef<HTMLUListElement>(null);
  const shown = all || limit === undefined ? testimonials : testimonials.slice(0, limit);
  const more = testimonials.length - shown.length;
  return (
    <div className="@container grid gap-6">
      <ul ref={list} className="-mb-4 columns-1 gap-4 @xl:columns-2 @4xl:columns-3">
        {shown.map((testimonial, index) => (
          <motion.li
            key={testimonial.id}
            tabIndex={-1}
            // Only the ones that were asked for come in. The first are there from the start.
            initial={all && index >= (limit ?? 0) ? { opacity: 0, y: reduced ? 0 : 16 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...spring.smooth, delay: Math.max(0, index - (limit ?? 0)) * 0.04 }}
            className="mb-4 break-inside-avoid rounded-xl outline-none"
          >
            <TestimonialCard testimonial={testimonial} />
          </motion.li>
        ))}
      </ul>
      {more > 0 && (
        <Button
          variant="outline"
          className="justify-self-center"
          onClick={() => {
            setAll(true);
            // The button goes, so the focus moves to the first new one.
            requestAnimationFrame(() => {
              const next = list.current?.children[limit ?? 0] as HTMLElement | undefined;
              next?.focus({ preventScroll: true });
            });
          }}
        >
          Show {more} more
        </Button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Scrolling past                                                                               */
/* -------------------------------------------------------------------------------------------- */

type MovingProps = {
  testimonials: Testimonial[];
  label: string;
  speed: number;
  paused: boolean;
};

/** Deals them out in turn, like cards. Never more piles than there are cards. */
function deal(testimonials: Testimonial[], piles: number) {
  const count = Math.max(1, Math.min(piles, testimonials.length));
  return Array.from({ length: count }, (_, pile) =>
    testimonials.filter((_, index) => index % count === pile),
  );
}

const part = (label: string, index: number, count: number) =>
  count > 1 ? `${label}, ${index + 1} of ${count}` : label;

function Rows({ testimonials, label, rows, speed, paused }: MovingProps & { rows: number }) {
  const piles = deal(testimonials, rows);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {piles.map((pile, index) => (
        <Marquee
          key={pile[0]?.id ?? index}
          label={part(label, index, piles.length)}
          direction={index % 2 === 0 ? "left" : "right"}
          speed={speed}
          paused={paused}
          gap="1rem"
          // Every card as tall as the tallest in its row.
          className="[&>div>div>div]:items-stretch"
        >
          {pile.map((testimonial) => (
            <TestimonialCard
              key={testimonial.id}
              testimonial={testimonial}
              className="w-72 shrink-0 sm:w-80"
            />
          ))}
        </Marquee>
      ))}
    </div>
  );
}

function Wall({ testimonials, label, height, speed, paused }: MovingProps & { height: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  // Every testimonial has to be in some column, so they're dealt out again as it gets wider.
  const [columns, setColumns] = React.useState(1);
  React.useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => {
      const width = node.clientWidth;
      setColumns(width >= 880 ? 3 : width >= 560 ? 2 : 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const piles = deal(testimonials, columns);
  return (
    <div ref={box} className="flex gap-4" style={{ height }}>
      {piles.map((pile, index) => (
        <Marquee
          key={`${piles.length}-${pile[0]?.id ?? index}`}
          label={part(label, index, piles.length)}
          direction={index % 2 === 0 ? "up" : "down"}
          // Not quite the same speed, so they never line up for long.
          speed={speed * (1 + (index % 3) * 0.15)}
          paused={paused}
          gap="1rem"
          className="h-full flex-1"
        >
          {pile.map((testimonial) => (
            <TestimonialCard
              key={testimonial.id}
              testimonial={testimonial}
              className="w-full shrink-0"
            />
          ))}
        </Marquee>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* One at a time                                                                                */
/* -------------------------------------------------------------------------------------------- */

function Spotlight({ testimonials, every }: { testimonials: Testimonial[]; every?: number }) {
  const reduced = useReducedMotionConfig();
  const [chosen, setChosen] = React.useState(0);
  const [stopped, setStopped] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const progress = useMotionValue(0);
  // There may be fewer than there were.
  const at = Math.min(chosen, testimonials.length - 1);
  const turning = Boolean(every) && !stopped && !reduced && testimonials.length > 1;

  useAnimationFrame((_, delta) => {
    if (!turning || held || !every) return;
    // Back from another tab, a frame can seem to last for minutes.
    const next = progress.get() + Math.min(delta, 100) / (every * 1000);
    if (next < 1) return progress.set(next);
    progress.set(0);
    setChosen((at + 1) % testimonials.length);
  });

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only holds still while someone reads
    <div
      onPointerEnter={(event) => event.pointerType !== "touch" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
      }}
      className="mx-auto grid max-w-3xl justify-items-center gap-8 text-center"
    >
      {/* All in one place, so it's as tall as the longest and the page never jumps. */}
      <div aria-live={turning ? "off" : "polite"} className="grid w-full items-center">
        {testimonials.map((testimonial, index) => {
          const active = index === at;
          return (
            <motion.figure
              key={testimonial.id}
              data-active={active || undefined}
              inert={!active}
              aria-hidden={!active || undefined}
              initial={false}
              animate={
                active
                  ? { opacity: 1, y: 0, filter: "blur(0px)", visibility: "visible" }
                  : {
                      opacity: 0,
                      y: reduced ? 0 : -12,
                      filter: reduced ? "blur(0px)" : "blur(6px)",
                      transitionEnd: { visibility: "hidden" },
                    }
              }
              transition={spring.smooth}
              className="col-start-1 row-start-1 grid justify-items-center gap-5"
            >
              {testimonial.rating !== undefined && (
                <Rating readOnly label="Rating" value={testimonial.rating} step={0.5} />
              )}
              <blockquote
                className={cn(
                  "text-xl leading-snug font-medium tracking-tight text-balance sm:text-3xl",
                  marks,
                  // The highlight is drawn across as the quote comes in.
                  "[&_mark]:bg-transparent [&_mark]:bg-linear-to-r [&_mark]:from-primary/25 [&_mark]:to-primary/25 [&_mark]:bg-no-repeat",
                  "[&_mark]:transition-[background-size] [&_mark]:delay-200 [&_mark]:duration-700 [&_mark]:ease-(--ease-smooth) motion-reduce:[&_mark]:transition-none",
                  active ? "[&_mark]:bg-size-[100%_100%]" : "[&_mark]:bg-size-[0%_100%]",
                )}
              >
                {testimonial.quote}
              </blockquote>
              <figcaption className="text-sm">
                <span className="[&>span]:justify-items-center [&_a]:justify-self-center">
                  <Who testimonial={testimonial} />
                </span>
              </figcaption>
            </motion.figure>
          );
        })}
      </div>
      {testimonials.length > 1 && (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
        <div role="group" aria-label="Choose whose" className="flex flex-wrap justify-center gap-3">
          {testimonials.map((testimonial, index) => {
            const active = index === at;
            return (
              <button
                key={testimonial.id}
                type="button"
                aria-label={testimonial.name}
                aria-pressed={active}
                onClick={() => {
                  setStopped(true);
                  setChosen(index);
                }}
                className={cn(
                  "relative cursor-pointer rounded-full p-1 outline-none transition-[opacity,scale] duration-(--duration-slow) ease-(--ease-spring) focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "scale-110" : "opacity-50 hover:opacity-100",
                )}
              >
                <Face testimonial={testimonial} />
                {active && <Ring progress={turning ? progress : undefined} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Around the chosen face. It fills up as its time runs out, when there's a time. */
function Ring({ progress }: { progress?: MotionValue<number> }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      strokeWidth={2}
      className="absolute inset-0 size-full -rotate-90 text-primary"
    >
      <circle cx="24" cy="24" r="23" stroke="currentColor" opacity={progress ? 0.2 : 1} />
      {progress && (
        <motion.circle
          cx="24"
          cy="24"
          r="23"
          stroke="currentColor"
          strokeLinecap="round"
          style={{ pathLength: progress }}
        />
      )}
    </svg>
  );
}

export {
  type Testimonial,
  TestimonialCard,
  type TestimonialCardProps,
  Testimonials,
  type TestimonialsProps,
};
