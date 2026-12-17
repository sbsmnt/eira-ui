"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A grid of steps, one row per track, with a playhead that sweeps across: a drum machine's
 * pattern, or any on/off schedule over time.
 *
 *   <StepSequencer
 *     label="Beat"
 *     tracks={[{ id: "kick", name: "Kick" }, { id: "snare", name: "Snare" }]}
 *     value={pattern}
 *     onValueChange={setPattern}
 *     playing={playing}
 *     tempo={120}
 *     onStep={(step, tracks) => tracks.forEach(play)}
 *   />
 *
 * Click a step to turn it on or off, or press and drag across a row to paint several. The
 * grid is one tab stop: arrow keys move between steps, Home and End jump along the row, and
 * Space or Enter toggles. While `playing`, its own clock steps through at `tempo` (in beats
 * a minute, with `stepsPerBeat` steps to a beat) and calls `onStep` with the tracks that
 * sound on each step, ready to play a sample or send a MIDI note. Pass `currentStep`
 * instead to follow a clock of your own. Steps under the playhead flash as they're played.
 */

type StepSequencerTrack = {
  id: string;
  name: string;
  /** The colour of the track's steps, any CSS colour. Defaults to the chart colours. */
  color?: string;
};

/** Which steps are on, per track id. */
type StepPattern = Record<string, boolean[]>;

type StepSequencerProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** Names the grid for screen readers. */
  label: string;
  tracks: StepSequencerTrack[];
  /** Steps in a row. Default 16. */
  steps?: number;
  value?: StepPattern;
  defaultValue?: StepPattern;
  onValueChange?: (value: StepPattern) => void;
  /** Runs the built-in clock. */
  playing?: boolean;
  /** Beats a minute for the built-in clock. Default 120. */
  tempo?: number;
  /** Steps to a beat, which also groups the columns. Default 4, so a step is a sixteenth. */
  stepsPerBeat?: number;
  /** Puts the playhead here, for a clock of your own; overrides the built-in one. */
  currentStep?: number;
  /** Runs on every step of the built-in clock with the ids of the tracks on at that step. */
  onStep?: (step: number, tracks: string[]) => void;
  /** Labels over the columns, such as days of the week. Default: beat numbers. */
  stepLabels?: string[];
};

const palette = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function emptyRow(steps: number) {
  return Array.from({ length: steps }, () => false);
}

/** Steps through `steps` at the tempo while playing, keeping time against the clock. */
function useClock(
  playing: boolean,
  interval: number,
  steps: number,
  onTick: (step: number) => void,
) {
  const [step, setStep] = React.useState(-1);
  const tick = React.useRef(onTick);
  tick.current = onTick;
  React.useEffect(() => {
    if (!playing) {
      setStep(-1);
      return;
    }
    let current = 0;
    let next = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    const run = () => {
      setStep(current);
      tick.current(current);
      current = (current + 1) % steps;
      next += interval;
      // Scheduling against the clock keeps the tempo steady even when a timer runs late.
      timer = setTimeout(run, Math.max(0, next - performance.now()));
    };
    run();
    return () => clearTimeout(timer);
  }, [playing, interval, steps]);
  return step;
}

function StepSequencer({
  label,
  tracks,
  steps = 16,
  value: valueProp,
  defaultValue,
  onValueChange,
  playing = false,
  tempo = 120,
  stepsPerBeat = 4,
  currentStep,
  onStep,
  stepLabels,
  className,
  ...props
}: StepSequencerProps) {
  const reduced = useReducedMotionConfig();
  const [uncontrolled, setUncontrolled] = React.useState<StepPattern>(defaultValue ?? {});
  const pattern = valueProp ?? uncontrolled;
  const latest = React.useRef(pattern);
  latest.current = pattern;
  const rowOf = (id: string) => {
    const row = pattern[id] ?? [];
    return Array.from({ length: steps }, (_, index) => Boolean(row[index]));
  };

  /** Turns the steps from one column to another, inclusive, on or off in one change. */
  const setStepOn = (trackId: string, index: number, on: boolean, through = index) => {
    const row = Array.from({ length: steps }, (_, i) => Boolean(latest.current[trackId]?.[i]));
    const [from, to] = index < through ? [index, through] : [through, index];
    let changed = false;
    for (let i = from; i <= to; i++) {
      if (row[i] === on) continue;
      row[i] = on;
      changed = true;
    }
    if (!changed) return;
    const next = { ...latest.current, [trackId]: row };
    latest.current = next;
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };

  const clockStep = useClock(
    playing && currentStep === undefined,
    60000 / tempo / stepsPerBeat,
    steps,
    (step) => {
      const sounding = tracks
        .filter((track) => latest.current[track.id]?.[step])
        .map((track) => track.id);
      onStep?.(step, sounding);
    },
  );
  const playhead = currentStep ?? clockStep;

  // One tab stop for the whole grid; arrow keys move this cursor.
  const [cursor, setCursor] = React.useState({ row: 0, column: 0 });
  const cells = React.useRef(new Map<string, HTMLButtonElement>());
  const moveTo = (row: number, column: number) => {
    const next = {
      row: Math.min(tracks.length - 1, Math.max(0, row)),
      column: Math.min(steps - 1, Math.max(0, column)),
    };
    setCursor(next);
    cells.current.get(`${next.row}:${next.column}`)?.focus();
  };

  // Painting: pressing a step sets it, and dragging along the row sets the steps passed over
  // the same way, filling in any a quick drag skipped.
  const paint = React.useRef<{ on: boolean; row: number; column: number } | null>(null);
  // Set when a press toggled a step, so the click that follows it doesn't toggle it back.
  const pressed = React.useRef(false);
  React.useEffect(() => {
    const stop = () => {
      paint.current = null;
      // The click lands in the same task as the release, if it lands at all.
      setTimeout(() => {
        pressed.current = false;
      });
    };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);

  // Each beat's steps get equal columns, with a narrow spacer column between beats, so the
  // gaps never take width from a step.
  const beats = Math.ceil(steps / stepsPerBeat);
  const beatColumns = `repeat(${stepsPerBeat}, minmax(1.75rem, 1fr))`;
  const template = [
    "auto",
    ...Array.from({ length: beats }, (_, beat) => {
      const count = Math.min(stepsPerBeat, steps - beat * stepsPerBeat);
      return count === stepsPerBeat ? beatColumns : `repeat(${count}, minmax(1.75rem, 1fr))`;
    }).flatMap((columns, beat) => (beat === 0 ? [columns] : ["0.125rem", columns])),
  ].join(" ");
  /** The grid column a step sits in: after the row headers and the spacers before it. */
  const columnOf = (index: number) => 2 + index + Math.floor(index / stepsPerBeat);

  return (
    <div data-slot="step-sequencer" className={cn("min-w-0", className)} {...props}>
      {/* Scrolls sideways when narrow. The padding, hidden by the negative margin, leaves room
          for steps that spring a little past full size, so they never add scrollbars. */}
      <div data-slot="step-sequencer-scroller" className="-m-1 overflow-x-auto p-1">
        {/* biome-ignore lint/a11y/useSemanticElements: an interactive ARIA grid, where arrow keys move one focus point through the steps */}
        <div
          role="grid"
          aria-label={label}
          aria-rowcount={tracks.length}
          aria-colcount={steps}
          className="grid w-full min-w-max gap-x-1 gap-y-1.5"
          style={{ gridTemplateColumns: template }}
        >
          {/* Column labels, with the playhead riding along above them. */}
          <div aria-hidden="true" className="col-span-full grid grid-cols-subgrid">
            <span />
            {Array.from({ length: steps }, (_, index) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: columns are positional
                key={index}
                className={cn(
                  "relative flex h-6 items-end justify-center pb-1 text-[0.625rem] text-muted-foreground tabular-nums",
                )}
                style={{ gridColumn: columnOf(index) }}
              >
                {stepLabels?.[index] ??
                  (index % stepsPerBeat === 0 ? index / stepsPerBeat + 1 : "")}
                {playhead === index && (
                  <motion.span
                    layoutId={`${label}-playhead`}
                    className="absolute top-0 size-1.5 rounded-full bg-primary"
                    transition={reduced ? { duration: 0 } : spring.snappy}
                  />
                )}
              </span>
            ))}
          </div>

          {tracks.map((track, rowIndex) => {
            const row = rowOf(track.id);
            const color = track.color ?? palette[rowIndex % palette.length];
            return (
              // biome-ignore lint/a11y/useSemanticElements: a row of the interactive grid above
              // biome-ignore lint/a11y/useFocusableInteractive: the steps inside the row take focus
              <div key={track.id} role="row" className="col-span-full grid grid-cols-subgrid">
                {/* biome-ignore lint/a11y/useSemanticElements: the header cell of an ARIA grid row */}
                {/* biome-ignore lint/a11y/useFocusableInteractive: a label; the steps take focus */}
                <span
                  role="rowheader"
                  className="flex items-center pr-3 text-sm font-medium whitespace-nowrap"
                >
                  <span
                    aria-hidden="true"
                    className="mr-2 size-2 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {track.name}
                </span>
                {row.map((on, column) => {
                  const isCursor = cursor.row === rowIndex && cursor.column === column;
                  const hit = on && playhead === column;
                  return (
                    // biome-ignore lint/a11y/useSemanticElements: a cell of an ARIA grid row
                    // biome-ignore lint/a11y/useFocusableInteractive: the button inside takes focus
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: steps are positional
                      key={column}
                      role="gridcell"
                      style={{ gridColumn: columnOf(column) }}
                    >
                      <button
                        ref={(element) => {
                          const key = `${rowIndex}:${column}`;
                          if (element) cells.current.set(key, element);
                          else cells.current.delete(key);
                        }}
                        type="button"
                        tabIndex={isCursor ? 0 : -1}
                        aria-pressed={on}
                        aria-label={`${track.name}, ${stepLabels?.[column] ?? `step ${column + 1}`}`}
                        data-slot="step-sequencer-step"
                        data-playing={playhead === column || undefined}
                        onFocus={() => setCursor({ row: rowIndex, column })}
                        onPointerDown={(event) => {
                          if (event.button !== 0) return;
                          // Let the pointer move into other steps, so a drag paints them.
                          event.currentTarget.releasePointerCapture?.(event.pointerId);
                          paint.current = { on: !on, row: rowIndex, column };
                          pressed.current = true;
                          setStepOn(track.id, column, !on);
                        }}
                        onPointerEnter={() => {
                          const stroke = paint.current;
                          if (!stroke) return;
                          const sameRow = stroke.row === rowIndex;
                          setStepOn(track.id, column, stroke.on, sameRow ? stroke.column : column);
                          paint.current = { ...stroke, row: rowIndex, column };
                        }}
                        onClick={() => {
                          // A pointer toggled the step on press already; keys toggle it here.
                          if (pressed.current) pressed.current = false;
                          else setStepOn(track.id, column, !on);
                        }}
                        onKeyDown={(event) => {
                          const moves: Record<string, [number, number]> = {
                            ArrowUp: [rowIndex - 1, column],
                            ArrowDown: [rowIndex + 1, column],
                            ArrowLeft: [rowIndex, column - 1],
                            ArrowRight: [rowIndex, column + 1],
                            Home: [rowIndex, 0],
                            End: [rowIndex, steps - 1],
                          };
                          const target = moves[event.key];
                          if (!target) return;
                          event.preventDefault();
                          moveTo(target[0], target[1]);
                        }}
                        className={cn(
                          "relative grid h-8 w-full touch-none place-items-center rounded-md outline-none",
                          "transition-colors duration-(--duration-fast)",
                          column % stepsPerBeat === 0 ? "bg-muted" : "bg-muted/55",
                          playhead === column && "bg-foreground/12",
                          "hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring",
                        )}
                      >
                        <motion.span
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md"
                          style={{ backgroundColor: color }}
                          initial={false}
                          animate={{
                            opacity: on ? 1 : 0,
                            // A hit dips like a struck pad and glows. Neither grows the step, so
                            // the last column never spills out of the grid's scroll area.
                            scale: on ? (hit && !reduced ? [1, 0.86, 1] : 1) : 0.5,
                            filter: hit ? ["brightness(1.5)", "brightness(1)"] : "brightness(1)",
                            boxShadow: hit
                              ? [`0 0 14px 0 ${color}`, "0 0 0px 0 transparent"]
                              : "0 0 0px 0 transparent",
                          }}
                          transition={
                            reduced
                              ? { duration: 0 }
                              : hit
                                ? { duration: 0.28, ease: "easeOut" }
                                : spring.bouncy
                          }
                        />
                      </button>
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export {
  emptyRow,
  type StepPattern,
  StepSequencer,
  type StepSequencerProps,
  type StepSequencerTrack,
};
