import type { StepPattern } from "@eira/ui/components/step-sequencer";

/** The dark of the panels, the same in every kit. */
export const NIGHT = "#0b0b14";

/** One sound for each letter of the name. */
export const tracks = [
  { id: "clap", letter: "C", name: "Clap" },
  { id: "under", letter: "U", name: "Undertone" },
  { id: "bass", letter: "B", name: "Bass drum" },
  { id: "open", letter: "O", name: "Open hat" },
  { id: "snare", letter: "S", name: "Snare" },
] as const;

export type TrackId = (typeof tracks)[number]["id"];

/** A field of flat colour, the text on it, and the side of the blocks that stand on it. */
type Field = { bg: string; ink: string; side: string };

export type Kit = {
  id: string;
  name: string;
  meaning: string;
  about: string;
  tempo: number;
  /** What the sounds are made of. Frequencies in hertz, lengths in seconds. */
  sound: {
    kick: { from: number; to: number; length: number };
    snare: { note: number; above: number; length: number };
    hat: { above: number; length: number };
    clap: { around: number; length: number };
    under: { wave: OscillatorType; root: number; length: number; notes: number[] };
  };
  pattern: StepPattern;
  colors: {
    hero: { from: string; to: string };
    /** The letters: the front runs from one colour to another, and each side has its own. */
    letters: { top: string; bottom: string; right: string; under: string };
    kits: Field & { face: string; faceInk: string };
    beat: Field;
    parts: Field;
    /** One for each sound, read against the dark panel. */
    tracks: [string, string, string, string, string];
  };
};

/** Writes a beat the way it looks: x is a hit. */
const beat = (rows: Record<TrackId, string>): StepPattern =>
  Object.fromEntries(
    Object.entries(rows).map(([id, row]) => [id, [...row].map((step) => step === "x")]),
  );

export const kits: [Kit, ...Kit[]] = [
  {
    id: "azulejo",
    name: "Azulejo",
    meaning: "Glazed tile",
    about: "Clean and hard-edged. Every hit is a square of colour, and they all line up.",
    tempo: 122,
    sound: {
      kick: { from: 170, to: 48, length: 0.42 },
      snare: { note: 190, above: 1800, length: 0.18 },
      hat: { above: 7500, length: 0.12 },
      clap: { around: 1500, length: 0.2 },
      under: {
        wave: "square",
        root: 110,
        length: 0.2,
        notes: [0, 0, 7, 0, 10, 0, 7, 0, 3, 0, 7, 0, 12, 10, 7, 5],
      },
    },
    pattern: beat({
      bass: "x...x...x...x...",
      snare: "...x......x..x..",
      open: "..x...x...x...xx",
      clap: "....x.......x..x",
      under: "x.x..x..x.x..x.x",
    }),
    colors: {
      hero: { from: "#0a1a8c", to: "#4f7bff" },
      letters: { top: "#ffffff", bottom: "#cfe0ff", right: "#ff7a2f", under: "#b83c00" },
      kits: {
        bg: "#c9d9ff",
        ink: "#0a1550",
        side: "#ff7a2f",
        face: "#1a2fd0",
        faceInk: "#ffffff",
      },
      beat: { bg: "#ff8f4a", ink: "#1f0c00", side: "#1a2fd0" },
      parts: { bg: "#1a2fd0", ink: "#ffffff", side: "#ff8f4a" },
      tracks: ["#ffd27a", "#5f86ff", "#ff8f4a", "#ffffff", "#9db9ff"],
    },
  },
  {
    id: "manjerico",
    name: "Manjerico",
    meaning: "Bush basil",
    about: "Loose and warm, for a street party in June. The snare does most of the talking.",
    tempo: 104,
    sound: {
      kick: { from: 130, to: 54, length: 0.34 },
      snare: { note: 240, above: 2600, length: 0.11 },
      hat: { above: 5200, length: 0.07 },
      clap: { around: 1100, length: 0.14 },
      under: {
        wave: "triangle",
        root: 110,
        length: 0.3,
        notes: [0, 4, 7, 4, 0, 4, 9, 7, 5, 4, 2, 4, 7, 9, 7, 4],
      },
    },
    pattern: beat({
      bass: "x..x..x.x..x..x.",
      snare: "..xx.x....xx.x.x",
      open: "x.xxx.xxx.xxx.xx",
      clap: "....x..x....x...",
      under: "x..x..x...x.x...",
    }),
    colors: {
      hero: { from: "#00402c", to: "#0fa968" },
      letters: { top: "#fff3f8", bottom: "#ffb3d4", right: "#d81e74", under: "#7a0d40" },
      kits: {
        bg: "#ffc4dd",
        ink: "#04301f",
        side: "#f0438f",
        face: "#00573a",
        faceInk: "#ffffff",
      },
      beat: { bg: "#9fe58a", ink: "#062413", side: "#00573a" },
      parts: { bg: "#00573a", ink: "#ffffff", side: "#f56aa8" },
      tracks: ["#ffc4dd", "#3fd08d", "#ff7db5", "#ffffff", "#9fe58a"],
    },
  },
  {
    id: "brasa",
    name: "Brasa",
    meaning: "Ember",
    about: "Slow and heavy. The bass drum rings long enough to feel the heat coming off it.",
    tempo: 88,
    sound: {
      kick: { from: 120, to: 38, length: 0.8 },
      snare: { note: 150, above: 1200, length: 0.34 },
      hat: { above: 9000, length: 0.3 },
      clap: { around: 900, length: 0.34 },
      under: {
        wave: "sawtooth",
        root: 55,
        length: 0.42,
        notes: [0, 0, 0, 3, 0, 0, 5, 0, 0, 0, 0, 3, 7, 0, 6, 5],
      },
    },
    pattern: beat({
      bass: "x......x..x.....",
      snare: "......x......xx.",
      open: "..x...x...x...x.",
      clap: "....x.......x...",
      under: "x..x..x...xx..x.",
    }),
    colors: {
      hero: { from: "#5c0716", to: "#ff5a1f" },
      letters: { top: "#fff6c9", bottom: "#ffd23f", right: "#8f0f26", under: "#4a0512" },
      kits: {
        bg: "#ffd23f",
        ink: "#3a0610",
        side: "#ff5a1f",
        face: "#a3112a",
        faceInk: "#ffffff",
      },
      beat: { bg: "#ff7547", ink: "#2b0508", side: "#8f0f26" },
      parts: { bg: "#470814", ink: "#ffe9a8", side: "#ff5a1f" },
      tracks: ["#ff9e80", "#ff4d6a", "#ff7547", "#fff6c9", "#ffd23f"],
    },
  },
  {
    id: "mare",
    name: "Maré",
    meaning: "Tide",
    about: "Quick on top, calm underneath. Notes roll in and pull back over a broken beat.",
    tempo: 138,
    sound: {
      kick: { from: 210, to: 52, length: 0.28 },
      snare: { note: 280, above: 3200, length: 0.1 },
      hat: { above: 8200, length: 0.05 },
      clap: { around: 2100, length: 0.16 },
      under: {
        wave: "sine",
        root: 146.83,
        length: 0.45,
        notes: [0, 3, 7, 10, 12, 10, 7, 3, 0, 3, 7, 10, 15, 12, 10, 7],
      },
    },
    pattern: beat({
      bass: "x.x.......x..x..",
      snare: "........x......x",
      open: "xxxxxx.xxxxxxx.x",
      clap: "....x..x.x..x...",
      under: "x.xxx.x.x.xx.xx.",
    }),
    colors: {
      hero: { from: "#1a0b4e", to: "#8a4dff" },
      letters: { top: "#f0ffff", bottom: "#7ff0ee", right: "#2a5fe0", under: "#0b5a55" },
      kits: {
        bg: "#a3efe8",
        ink: "#150a3c",
        side: "#8a4dff",
        face: "#2a1180",
        faceInk: "#ffffff",
      },
      beat: { bg: "#c6b5ff", ink: "#150a3c", side: "#5a22e0" },
      parts: { bg: "#2a1180", ink: "#ffffff", side: "#5fe3dd" },
      tracks: ["#c6b5ff", "#7fb0ff", "#a98bff", "#ffffff", "#5fe3dd"],
    },
  },
];
