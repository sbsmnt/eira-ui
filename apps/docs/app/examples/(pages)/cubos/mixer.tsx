"use client";

import { Fader } from "@eira/ui/components/fader";
import { Knob } from "@eira/ui/components/knob";
import { useEffect, useState } from "react";
import { type TrackId, tracks } from "./kits";
import type { Machine, Shape } from "./sound";

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

/** A strip for each sound: how high, how long and how loud. */
export function Mixer({
  machine,
  shapes,
  onShapeChange,
}: {
  machine: Machine;
  shapes: Record<TrackId, Shape>;
  onShapeChange: (id: TrackId, shape: Shape) => void;
}) {
  const [faders, setFaders] = useState<Record<string, number>>({});
  const levels = useLevels(machine);

  return (
    <div className="-m-1 overflow-x-auto p-1 pb-3">
      <ul className="grid min-w-120 grid-cols-5 gap-3">
        {tracks.map(({ id, letter, name }) => (
          <li
            key={id}
            // The colour of the sound's steps in the grid above.
            style={{ "--primary": `var(--track-${id})` } as React.CSSProperties}
            className="grid justify-items-center gap-5"
          >
            {/* biome-ignore lint/a11y/useSemanticElements: controls of an instrument, not a form */}
            <div role="group" aria-label={name} className="grid justify-items-center gap-5">
              <span
                aria-hidden="true"
                className="grid size-9 place-items-center bg-(--primary) text-lg font-extrabold text-[#0b0b14]"
              >
                {letter}
              </span>
              <Knob
                label="Tune"
                size="sm"
                bipolar
                min={-12}
                max={12}
                value={shapes[id].tune}
                onValueChange={(tune) => onShapeChange(id, { ...shapes[id], tune })}
                formatValue={signed}
              />
              <Knob
                label="Length"
                size="sm"
                min={25}
                max={300}
                step={5}
                resetValue={100}
                value={Math.round(shapes[id].length * 100)}
                onValueChange={(length) =>
                  onShapeChange(id, { ...shapes[id], length: length / 100 })
                }
                formatValue={(value) => `${value}%`}
              />
              <Fader
                label="Level"
                value={faders[id] ?? 0}
                onValueChange={(level) => {
                  setFaders((all) => ({ ...all, [id]: level }));
                  machine.setLevel(id, level);
                }}
                ticks={[0, -12, -30]}
                level={levels[id] ?? -60}
                className="h-60"
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What the meters show, looked at 30 times a second and only passed on when it has changed. */
function useLevels(machine: Machine) {
  const [levels, setLevels] = useState<Partial<Record<TrackId, number>>>({});
  useEffect(() => {
    const timer = setInterval(() => {
      if (!machine.awake) return;
      setLevels((before) => {
        const now = Object.fromEntries(
          tracks.map(({ id }) => {
            // Meters jump up, and take their time coming down.
            const fallen = (before[id] ?? -60) - 2.5;
            return [id, Math.round(Math.max(machine.levelOf(id), fallen, -60))];
          }),
        );
        return tracks.some(({ id }) => now[id] !== before[id]) ? now : before;
      });
    }, 33);
    return () => clearInterval(timer);
  }, [machine]);
  return levels;
}
