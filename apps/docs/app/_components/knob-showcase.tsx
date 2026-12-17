"use client";

import { Button } from "@eira/ui/components/button";
import { Knob } from "@eira/ui/components/knob";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

function formatHertz(hz: number) {
  return hz >= 1000 ? `${(hz / 1000).toFixed(1)} kHz` : `${hz} Hz`;
}

function formatPan(pan: number) {
  if (pan === 0) return "C";
  return pan < 0 ? `L${-pan}` : `R${pan}`;
}

function SynthVoice() {
  const [cutoff, setCutoff] = useState(2400);
  const [resonance, setResonance] = useState(35);
  const [drive, setDrive] = useState(6);
  const [pan, setPan] = useState(0);
  return (
    <div className="flex flex-wrap justify-center gap-8 rounded-xl border bg-surface px-8 py-6">
      <Knob
        label="Cutoff"
        value={cutoff}
        onValueChange={setCutoff}
        min={20}
        max={12000}
        step={10}
        formatValue={formatHertz}
      />
      <Knob
        label="Resonance"
        value={resonance}
        onValueChange={setResonance}
        formatValue={(value) => `${value}%`}
      />
      <Knob
        label="Drive"
        value={drive}
        onValueChange={setDrive}
        max={24}
        step={0.5}
        formatValue={(db) => `${db.toFixed(1)} dB`}
      />
      <Knob
        label="Pan"
        bipolar
        min={-50}
        max={50}
        value={pan}
        onValueChange={setPan}
        formatValue={formatPan}
      />
    </div>
  );
}

type MidiStatus = "idle" | "listening" | "unsupported" | "denied";

const statusText: Record<MidiStatus, string> = {
  idle: "Connect a controller, then turn its knobs sending CC 1 to 4.",
  listening: "Listening on every input and channel for CC 1 to 4.",
  unsupported: "This browser has no Web MIDI. Try Chrome, Edge or Firefox.",
  denied: "MIDI access was refused.",
};

function MidiKnobs() {
  // MIDI control changes run 0 to 127, so the knobs use that range too.
  const [values, setValues] = useState([64, 32, 96, 64]);
  const [status, setStatus] = useState<MidiStatus>("idle");
  const access = useRef<MIDIAccess | null>(null);

  useEffect(
    () => () => {
      if (!access.current) return;
      access.current.onstatechange = null;
      for (const input of access.current.inputs.values()) input.onmidimessage = null;
    },
    [],
  );

  const listen = (input: MIDIInput) => {
    input.onmidimessage = (event) => {
      const [kind = 0, control = 0, value = 0] = event.data ?? [];
      // A control change, on any channel, from controllers 1 to 4.
      if ((kind & 0xf0) !== 0xb0 || control < 1 || control > 4) return;
      setValues((current) => current.map((old, index) => (index === control - 1 ? value : old)));
    };
  };

  const connect = async () => {
    if (!("requestMIDIAccess" in navigator)) {
      setStatus("unsupported");
      return;
    }
    try {
      const midi = await navigator.requestMIDIAccess();
      access.current = midi;
      for (const input of midi.inputs.values()) listen(input);
      // Controllers plugged in later are picked up too.
      midi.onstatechange = (event) => {
        const port = (event as MIDIConnectionEvent).port;
        if (port?.type === "input" && port.state === "connected") listen(port as MIDIInput);
      };
      setStatus("listening");
    } catch {
      setStatus("denied");
    }
  };

  return (
    <div className="grid justify-items-center gap-5">
      <div className="flex flex-wrap justify-center gap-6">
        {["Attack", "Decay", "Sustain", "Release"].map((name, index) => (
          <Knob
            key={name}
            label={name}
            max={127}
            value={values[index]}
            onValueChange={(value) =>
              setValues((current) => current.map((old, i) => (i === index ? value : old)))
            }
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button size="sm" variant="outline" onClick={connect} disabled={status === "listening"}>
          {status === "listening" ? "Connected" : "Connect MIDI"}
        </Button>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {statusText[status]}
        </p>
      </div>
    </div>
  );
}

export function KnobShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Synth voice"
        description="Drag up or right to turn a knob up, hold Shift for fine control, and double-click to reset. With a knob focused, the arrow keys and the mouse wheel turn it too. Pan is bipolar: it fills from the centre and catches there."
      >
        <SynthVoice />
      </Demo>
      <Demo
        title="Driven by MIDI"
        description="Knobs are controlled inputs, so a hardware controller can turn them. Connect one with Web MIDI and its first four control changes move these knobs, springing smoothly between values."
      >
        <MidiKnobs />
      </Demo>
      <Demo
        title="Sizes"
        description="Small, medium and large, and a knob with its label kept for screen readers only."
      >
        <div className="flex flex-wrap items-end justify-center gap-8">
          <Knob label="Small" size="sm" defaultValue={30} />
          <Knob label="Medium" defaultValue={55} />
          <Knob label="Large" size="lg" defaultValue={80} />
          <Knob label="Volume" hideLabel defaultValue={70} />
        </div>
      </Demo>
      <Demo title="Disabled" description="A disabled knob shows its value but can't be turned.">
        <Knob label="Locked" defaultValue={40} disabled />
      </Demo>
    </div>
  );
}
