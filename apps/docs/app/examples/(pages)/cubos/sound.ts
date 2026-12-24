import type { Kit, TrackId } from "./kits";
import { tracks } from "./kits";

/** How far a sound is turned from the way the kit plays it. */
export type Shape = {
  /** Semitones up or down. */
  tune: number;
  /** Times the kit's own length. */
  length: number;
};

type Rig = {
  context: AudioContext;
  filter: BiquadFilterNode;
  noise: AudioBuffer;
  channels: Map<TrackId, { fader: GainNode; meter: AnalyserNode }>;
};

/**
 * Makes the sounds, with nothing to download: tones that fall in pitch, and noise through filters.
 * The browser only allows sound after a press, so it starts silent until `wake` is called from one.
 */
export class Machine {
  private rig?: Rig;
  private samples = new Float32Array(512);
  private levels = new Map<TrackId, number>();
  private cutoff = 18000;

  get awake() {
    return this.rig?.context.state === "running";
  }

  wake() {
    this.rig ??= this.build();
    if (!this.awake) void this.rig.context.resume();
  }

  close() {
    void this.rig?.context.close();
    this.rig = undefined;
  }

  private build(): Rig {
    const context = new AudioContext({ latencyHint: "interactive" });
    const limiter = context.createDynamicsCompressor();
    const out = context.createGain();
    const filter = context.createBiquadFilter();
    out.gain.value = 0.7;
    filter.type = "lowpass";
    filter.frequency.value = this.cutoff;
    filter.connect(limiter).connect(out).connect(context.destination);

    const channels: Rig["channels"] = new Map();
    for (const { id } of tracks) {
      const fader = context.createGain();
      const meter = context.createAnalyser();
      fader.gain.value = gainOf(this.levels.get(id) ?? 0);
      meter.fftSize = 512;
      fader.connect(meter).connect(filter);
      channels.set(id, { fader, meter });
    }

    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return { context, filter, noise, channels };
  }

  setLevel(id: TrackId, decibels: number) {
    this.levels.set(id, decibels);
    const { rig } = this;
    rig?.channels
      .get(id)
      ?.fader.gain.setTargetAtTime(gainOf(decibels), rig.context.currentTime, 0.01);
  }

  setCutoff(hertz: number) {
    this.cutoff = hertz;
    const { rig } = this;
    rig?.filter.frequency.setTargetAtTime(hertz, rig.context.currentTime, 0.02);
  }

  /** How loud a channel is right now, in decibels. */
  levelOf(id: TrackId) {
    const meter = this.rig?.channels.get(id)?.meter;
    if (!meter) return -60;
    meter.getFloatTimeDomainData(this.samples);
    let peak = 0;
    for (const sample of this.samples) peak = Math.max(peak, Math.abs(sample));
    return Math.max(-60, 20 * Math.log10(peak || 0.001));
  }

  play(id: TrackId, sound: Kit["sound"], shape: Shape, step = 0) {
    const { rig } = this;
    const out = rig?.channels.get(id)?.fader;
    if (!rig || !out) return;
    const at = rig.context.currentTime + 0.005;
    const pitch = 2 ** (shape.tune / 12);

    if (id === "bass") {
      const { from, to, length } = sound.kick;
      fall(rig, out, at, from * pitch, to * pitch, length * shape.length);
    } else if (id === "snare") {
      // The skin on top, and the wires that rattle under it.
      const { note, above, length } = sound.snare;
      fall(rig, out, at, note * 1.6 * pitch, note * pitch, length * 0.7 * shape.length);
      hiss(rig, out, at, "highpass", above * pitch, length * shape.length, 0.55);
    } else if (id === "open") {
      const { above, length } = sound.hat;
      hiss(rig, out, at, "highpass", above * pitch, length * shape.length, 0.5);
    } else if (id === "clap") {
      // Several hands, never quite together.
      const { around, length } = sound.clap;
      for (const late of [0, 0.011, 0.023]) {
        hiss(rig, out, at + late, "bandpass", around * pitch, 0.02, 0.9);
      }
      hiss(rig, out, at + 0.032, "bandpass", around * pitch, length * shape.length, 1);
    } else {
      const { wave, root, length, notes } = sound.under;
      const note = root * pitch * 2 ** ((notes[step % notes.length] ?? 0) / 12);
      tone(rig, out, at, wave, note, length * shape.length);
    }
  }
}

/** A gain that jumps up, then dies away. */
function pluck({ context }: Rig, out: AudioNode, at: number, peak: number, length: number) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.003 + length);
  gain.connect(out);
  return gain;
}

/** A tone that drops, like a struck skin. */
function fall(rig: Rig, out: AudioNode, at: number, from: number, to: number, length: number) {
  const osc = rig.context.createOscillator();
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + Math.min(0.12, length / 2));
  osc.connect(pluck(rig, out, at, 0.95, length));
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** A note that starts bright and softens. */
function tone(
  rig: Rig,
  out: AudioNode,
  at: number,
  wave: OscillatorType,
  note: number,
  length: number,
) {
  const osc = rig.context.createOscillator();
  const soften = rig.context.createBiquadFilter();
  osc.type = wave;
  osc.frequency.value = note;
  soften.type = "lowpass";
  soften.frequency.setValueAtTime(Math.min(12000, note * 9), at);
  soften.frequency.exponentialRampToValueAtTime(note * 1.5, at + length);
  osc.connect(soften).connect(pluck(rig, out, at, 0.32, length));
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** Noise through a filter. */
function hiss(
  rig: Rig,
  out: AudioNode,
  at: number,
  type: BiquadFilterType,
  frequency: number,
  length: number,
  peak: number,
) {
  const source = rig.context.createBufferSource();
  const filter = rig.context.createBiquadFilter();
  source.buffer = rig.noise;
  source.loop = true;
  filter.type = type;
  filter.frequency.value = Math.min(16000, frequency);
  source.connect(filter).connect(pluck(rig, out, at, peak, length));
  source.start(at, Math.random() * 0.8);
  source.stop(at + length + 0.05);
}

/** The bottom of the fader is silence. */
const gainOf = (decibels: number) => (decibels <= -60 ? 0 : 10 ** (decibels / 20));
