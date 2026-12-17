"use client";

import { Fader } from "@eira/ui/components/fader";
import { useEffect, useState } from "react";
import { Demo } from "~/app/_components/demo";

const channels = [
  { name: "Vocals", gain: -4 },
  { name: "Guitar", gain: -9 },
  { name: "Bass", gain: -6 },
  { name: "Drums", gain: -2 },
];

/** A made-up signal per channel, in dB, wandering like music would. */
function useSignals(count: number) {
  const [signals, setSignals] = useState(() => Array.from({ length: count }, () => -60));
  useEffect(() => {
    let t = 0;
    const timer = setInterval(() => {
      t += 1;
      setSignals((current) =>
        current.map((_, index) => {
          const beat = Math.max(0, Math.sin((t + index * 3) / 2.2)) * 10;
          return -14 + beat + Math.random() * 4 - index;
        }),
      );
    }, 70);
    return () => clearInterval(timer);
  }, []);
  return signals;
}

function Mixer() {
  const [gains, setGains] = useState(channels.map((channel) => channel.gain));
  const [master, setMaster] = useState(0);
  const signals = useSignals(channels.length);
  // Each meter shows its signal after its fader; the master meter shows the loudest, after master.
  const levels = signals.map((signal, index) => Math.min(6, signal + (gains[index] ?? 0)));
  const masterLevel = Math.min(6, Math.max(...levels) + master);
  return (
    <div className="flex flex-wrap justify-center gap-6 rounded-xl border bg-surface px-6 py-5">
      {channels.map((channel, index) => (
        <Fader
          key={channel.name}
          label={channel.name}
          value={gains[index]}
          onValueChange={(value) =>
            setGains((current) => current.map((old, i) => (i === index ? value : old)))
          }
          level={levels[index]}
        />
      ))}
      <div className="w-px self-stretch bg-border" />
      <Fader label="Master" value={master} onValueChange={setMaster} level={masterLevel} />
    </div>
  );
}

export function FaderShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Mixer"
        description="Drag a cap, or press the track to jump there. The meters go amber above -6 dB and red above 0 dB, and their peak markers hold for a moment before falling. Pull Drums up to see it clip; double-click a cap to return it to 0 dB."
      >
        <Mixer />
      </Demo>
      <Demo
        title="Any scale"
        description="Not just decibels: here a volume in percent, with its own marks and no meter."
      >
        <Fader
          label="Volume"
          min={0}
          max={100}
          step={1}
          unit="%"
          defaultValue={70}
          ticks={[0, 25, 50, 75, 100]}
        />
      </Demo>
    </div>
  );
}
