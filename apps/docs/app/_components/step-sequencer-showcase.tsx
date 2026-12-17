"use client";

import { Button } from "@eira/ui/components/button";
import { Knob } from "@eira/ui/components/knob";
import { type StepPattern, StepSequencer } from "@eira/ui/components/step-sequencer";
import { Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

const drums = [
  { id: "kick", name: "Kick" },
  { id: "snare", name: "Snare" },
  { id: "hat", name: "Hi-hat" },
  { id: "clap", name: "Clap" },
];

/** Reads a pattern like "x...x..." as on and off steps. */
function steps(row: string) {
  return [...row].map((step) => step === "x");
}

const groove: StepPattern = {
  kick: steps("x.....x...x....."),
  snare: steps("....x.......x..."),
  hat: steps("x.x.x.x.x.x.x.xx"),
  clap: steps("............x..x"),
};

/** Short drum sounds made with Web Audio, so the demo needs no samples. */
function useDrumKit() {
  const context = useRef<AudioContext | null>(null);
  useEffect(() => () => void context.current?.close(), []);

  const noise = (audio: AudioContext, seconds: number) => {
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    return source;
  };

  const envelope = (audio: AudioContext, peak: number, seconds: number) => {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(peak, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    gain.connect(audio.destination);
    return gain;
  };

  const play = (id: string) => {
    const audio = context.current;
    if (!audio) return;
    const now = audio.currentTime;
    if (id === "kick") {
      const osc = audio.createOscillator();
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
      osc.connect(envelope(audio, 0.9, 0.3));
      osc.start(now);
      osc.stop(now + 0.3);
      return;
    }
    const [type, frequency, peak, seconds] =
      id === "snare"
        ? (["highpass", 1200, 0.45, 0.16] as const)
        : id === "hat"
          ? (["highpass", 7000, 0.18, 0.05] as const)
          : (["bandpass", 1400, 0.5, 0.12] as const);
    const source = noise(audio, seconds);
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    source.connect(filter).connect(envelope(audio, peak, seconds));
    source.start(now);
  };

  /** Audio can only start after a click, so the Play button calls this first. */
  const wake = () => {
    context.current ??= new AudioContext();
    void context.current.resume();
  };

  return { play, wake };
}

function DrumMachine() {
  const [pattern, setPattern] = useState(groove);
  const [playing, setPlaying] = useState(false);
  const [tempo, setTempo] = useState(110);
  const kit = useDrumKit();
  return (
    <div className="grid w-full max-w-3xl gap-5 rounded-xl border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button
          variant={playing ? "outline" : "primary"}
          onClick={() => {
            kit.wake();
            setPlaying((current) => !current);
          }}
        >
          {playing ? <Square /> : <Play />}
          {playing ? "Stop" : "Play"}
        </Button>
        <Knob
          label="Tempo"
          size="sm"
          min={60}
          max={180}
          value={tempo}
          onValueChange={setTempo}
          formatValue={(bpm) => `${bpm} BPM`}
          className="grid-flow-col items-center gap-3"
        />
      </div>
      <StepSequencer
        label="Drum pattern"
        tracks={drums}
        value={pattern}
        onValueChange={setPattern}
        playing={playing}
        tempo={tempo}
        onStep={(_, sounding) => {
          for (const id of sounding) kit.play(id);
        }}
      />
    </div>
  );
}

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function StepSequencerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Drum machine"
        description="Press Play to hear it: each step calls onStep with the drums on it, played here with Web Audio, or sent as MIDI notes in your own app. Click steps or drag across a row to paint, and turn the tempo knob while it plays."
      >
        <DrumMachine />
      </Demo>
      <Demo
        title="Weekly schedule"
        description="The same grid with labelled columns and no clock, here deciding which emails go out on which days. The grid is one tab stop: move with the arrow keys and toggle with Space."
      >
        <StepSequencer
          className="w-full max-w-xl"
          label="Email schedule"
          steps={7}
          stepsPerBeat={7}
          stepLabels={weekdays}
          tracks={[
            { id: "newsletter", name: "Newsletter" },
            { id: "offers", name: "Offers" },
            { id: "reminders", name: "Reminders" },
          ]}
          defaultValue={{
            newsletter: steps("...x..."),
            offers: steps("....xx."),
            reminders: steps("x.x.x.."),
          }}
        />
      </Demo>
    </div>
  );
}
