"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A QR code for a link or any text, drawn as a sharp SVG. A new value opens out from the
 * middle over the old one.
 *
 *   <QRCode value="https://eira.example/tickets/42" className="size-48" />
 *   <QRCode value={url} variant="rounded" logo={<Logo />} />
 *
 * It's made on the spot with nothing sent anywhere, up to 2,953 bytes of text. The shorter the
 * value, the bigger its squares and the easier it is to scan. `variant` draws them "square",
 * "rounded" or as "dots". A `logo` sits in the middle, and the code then carries enough spare
 * information to be read without the part it hides.
 *
 * It stays dark on light in dark mode too, with a clear margin, because many scanners need
 * both. If you change the colours, keep the contrast high and the `color` the darker one.
 * `saveQRCode` downloads it as an SVG or PNG, and `encodeQR` gives you the plain grid.
 */

/* -------------------------------------------------------------------------------------------- */
/* Encoding                                                                                     */
/* -------------------------------------------------------------------------------------------- */

/** How much of the code can be lost and still read: about 7%, 15%, 25% or 30%. */
type QRLevel = "L" | "M" | "Q" | "H";

const LEVELS: QRLevel[] = ["L", "M", "Q", "H"];
const LEVEL_BITS: Record<QRLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

// From the standard (ISO/IEC 18004), for versions 1 to 40.
const ECC_PER_BLOCK: Record<QRLevel, number[]> = {
  L: [
    7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30,
    26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  M: [
    10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  ],
  Q: [
    13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30,
    30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  H: [
    17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
};
const BLOCKS: Record<QRLevel, number[]> = {
  L: [
    1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15,
    16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
  ],
  M: [
    1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25,
    26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
  Q: [
    1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34,
    35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
  ],
  H: [
    1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37,
    40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
  ],
};

/** Modules left for data and error correction once the fixed patterns are drawn. */
function rawModules(version: number) {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    result -= (25 * align - 10) * align - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

function dataCodewords(version: number, level: QRLevel) {
  const ecc = ECC_PER_BLOCK[level][version - 1] ?? 0;
  const blocks = BLOCKS[level][version - 1] ?? 0;
  return Math.floor(rawModules(version) / 8) - ecc * blocks;
}

/** Multiplies in the field the error correction works in, GF(2^8). */
function multiply(x: number, y: number) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function reedSolomonDivisor(degree: number) {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = multiply(result[j] ?? 0, root) ^ (result[j + 1] ?? 0);
    }
    root = multiply(root, 2);
  }
  return result;
}

function reedSolomonRemainder(data: number[], divisor: number[]) {
  const result = new Array<number>(divisor.length).fill(0);
  for (const byte of data) {
    const factor = byte ^ (result.shift() ?? 0);
    result.push(0);
    for (const [i, coefficient] of divisor.entries()) {
      result[i] = (result[i] ?? 0) ^ multiply(coefficient, factor);
    }
  }
  return result;
}

/** Splits the data into blocks, adds error correction to each, and deals them out in turn. */
function withErrorCorrection(data: number[], version: number, level: QRLevel) {
  const blocks = BLOCKS[level][version - 1] ?? 1;
  const ecc = ECC_PER_BLOCK[level][version - 1] ?? 0;
  const total = Math.floor(rawModules(version) / 8);
  const short = blocks - (total % blocks);
  const shortLength = Math.floor(total / blocks) - ecc;
  const divisor = reedSolomonDivisor(ecc);
  const parts: number[][] = [];
  const corrections: number[][] = [];
  let at = 0;
  for (let i = 0; i < blocks; i++) {
    const part = data.slice(at, at + shortLength + (i < short ? 0 : 1));
    at += part.length;
    parts.push(part);
    corrections.push(reedSolomonRemainder(part, divisor));
  }
  const result: number[] = [];
  for (const group of [parts, corrections]) {
    const longest = Math.max(...group.map((part) => part.length));
    for (let i = 0; i < longest; i++) {
      for (const part of group) {
        const byte = part[i];
        if (byte !== undefined) result.push(byte);
      }
    }
  }
  return result;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

type Grid = boolean[][];

const bit = (value: number, at: number) => ((value >>> at) & 1) !== 0;

/** How hard a grid would be to scan: long runs, solid blocks, look-alike corners, imbalance. */
function penalty(grid: Grid) {
  const size = grid.length;
  const at = (x: number, y: number) => grid[y]?.[x] ?? false;
  let score = 0;
  let dark = 0;
  for (const flipped of [false, true]) {
    for (let line = 0; line < size; line++) {
      let run = 0;
      let last: boolean | undefined;
      let recent = 0;
      for (let i = 0; i < size; i++) {
        const on = flipped ? at(line, i) : at(i, line);
        run = on === last ? run + 1 : 1;
        last = on;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
        recent = ((recent << 1) | (on ? 1 : 0)) & 0x7ff;
        if (i >= 10 && (recent === 0x05d || recent === 0x5d0)) score += 40;
        if (!flipped && on) dark++;
      }
    }
  }
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const on = at(x, y);
      if (on === at(x + 1, y) && on === at(x, y + 1) && on === at(x + 1, y + 1)) score += 3;
    }
  }
  return score + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
}

function draw(codewords: number[], version: number, level: QRLevel): Grid {
  const size = version * 4 + 17;
  const grid: Grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fixed: Grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (x: number, y: number, on: boolean) => {
    const row = grid[y];
    const fixedRow = fixed[y];
    if (!row || !fixedRow || x < 0 || x >= size) return;
    row[x] = on;
    fixedRow[x] = true;
  };

  // Timing lines, then the three corners with their clear border.
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ] as const) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, ring !== 2 && ring !== 4);
      }
    }
  }

  // The smaller squares that help with bent or tilted codes.
  if (version >= 2) {
    const count = Math.floor(version / 7) + 2;
    const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
    const places = [6];
    for (let i = count - 2; i >= 0; i--) places.push(size - 7 - i * step);
    for (const [i, cx] of places.entries()) {
      for (const [j, cy] of places.entries()) {
        const corner =
          (i === 0 && j === 0) || (i === 0 && j === count - 1) || (i === count - 1 && j === 0);
        if (corner) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }
  }

  if (version >= 7) {
    let rest = version;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (version << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, bit(bits, i));
      set(b, a, bit(bits, i));
    }
  }

  const drawFormat = (mask: number) => {
    const data = (LEVEL_BITS[level] << 3) | mask;
    let rest = data;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const bits = ((data << 10) | rest) ^ 0x5412;
    for (let i = 0; i <= 5; i++) set(8, i, bit(bits, i));
    set(8, 7, bit(bits, 6));
    set(8, 8, bit(bits, 7));
    set(7, 8, bit(bits, 8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(bits, i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(bits, i));
    set(8, size - 8, true);
  };
  drawFormat(0);

  // The data goes in two columns at a time, up and down, from the bottom right.
  let at = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - step : step;
        const row = grid[y];
        if (!row || fixed[y]?.[x]) continue;
        row[x] = bit(codewords[at >>> 3] ?? 0, 7 - (at & 7));
        at++;
      }
    }
  }

  const apply = (mask: number) => {
    const flips = MASKS[mask];
    for (const [y, row] of grid.entries()) {
      for (let x = 0; x < size; x++) {
        if (!fixed[y]?.[x] && flips?.(x, y)) row[x] = !row[x];
      }
    }
  };
  let best = 0;
  let lowest = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 8; mask++) {
    apply(mask);
    drawFormat(mask);
    const score = penalty(grid);
    if (score < lowest) {
      best = mask;
      lowest = score;
    }
    // The same mask again takes it off.
    apply(mask);
  }
  apply(best);
  drawFormat(best);
  return grid;
}

/**
 * The code as rows of dark (true) and light squares, in the smallest size that fits, or null
 * when the text is too long. `level` is the least it will use: spare room raises it for free.
 */
function encodeQR(value: string, level: QRLevel = "M"): boolean[][] | null {
  const bytes = [...new TextEncoder().encode(value)];
  const needed = (version: number) => 4 + (version < 10 ? 8 : 16) + bytes.length * 8;
  let version = 1;
  while (version <= 40 && needed(version) > dataCodewords(version, level) * 8) version++;
  if (version > 40) return null;

  let used = level;
  for (const stronger of LEVELS.slice(LEVELS.indexOf(level) + 1)) {
    if (needed(version) <= dataCodewords(version, stronger) * 8) used = stronger;
  }

  const bits: number[] = [];
  const push = (data: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((data >>> i) & 1);
  };
  push(0b0100, 4); // The data is bytes.
  push(bytes.length, version < 10 ? 8 : 16);
  for (const byte of bytes) push(byte, 8);
  const capacity = dataCodewords(version, used) * 8;
  push(0, Math.min(4, capacity - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) push(pad, 8);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    codewords.push(Number.parseInt(bits.slice(i, i + 8).join(""), 2));
  }
  return draw(withErrorCorrection(codewords, version, used), version, used);
}

/* -------------------------------------------------------------------------------------------- */
/* Drawing                                                                                      */
/* -------------------------------------------------------------------------------------------- */

type QRVariant = "square" | "rounded" | "dots";

/** The margin the standard asks for, in squares. */
const QUIET = 4;

/** A square at x, y with each corner rounded by its own radius, clockwise from the top left. */
function box(x: number, y: number, size: number, [a, b, c, d]: [number, number, number, number]) {
  const arc = (r: number, dx: number, dy: number) => (r ? `a${r} ${r} 0 0 1 ${dx} ${dy}` : "");
  return [
    `M${x + a} ${y}h${size - a - b}${arc(b, b, b)}`,
    `v${size - b - c}${arc(c, -c, c)}`,
    `h${-(size - c - d)}${arc(d, -d, -d)}`,
    `v${-(size - d - a)}${arc(a, a, -a)}z`,
  ].join("");
}

const even = (r: number): [number, number, number, number] => [r, r, r, r];

/** The whole code as one path. `hole` squares in the middle are left out for a logo. */
function pathOf(grid: Grid, variant: QRVariant, hole: number) {
  const size = grid.length;
  const from = (size - hole) / 2;
  const inHole = (x: number, y: number) =>
    hole > 0 && x >= from && x < from + hole && y >= from && y < from + hole;
  const inCorner = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  const on = (x: number, y: number) =>
    (grid[y]?.[x] ?? false) && !inHole(x, y) && (variant === "square" || !inCorner(x, y));

  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!on(x, y)) continue;
      if (variant === "square") {
        // Neighbours as one bar, so no hairlines show between them.
        let length = 1;
        while (on(x + length, y)) length++;
        path += `M${x} ${y}h${length}v1h${-length}z`;
        x += length - 1;
      } else if (variant === "dots") {
        path += box(x + 0.06, y + 0.06, 0.88, even(0.44));
      } else {
        // Only the corners that stick out are rounded, so touching squares flow together.
        const [up, right, down, left] = [on(x, y - 1), on(x + 1, y), on(x, y + 1), on(x - 1, y)];
        path += box(x, y, 1, [
          up || left ? 0 : 0.5,
          up || right ? 0 : 0.5,
          down || right ? 0 : 0.5,
          down || left ? 0 : 0.5,
        ]);
      }
    }
  }
  if (variant !== "square") {
    for (const [x, y] of [
      [0, 0],
      [size - 7, 0],
      [0, size - 7],
    ] as const) {
      // The middle one is cut out by the even-odd rule.
      path += box(x, y, 7, even(2.2)) + box(x + 1, y + 1, 5, even(1.4));
      path += box(x + 2, y + 2, 3, even(variant === "dots" ? 1.5 : 1));
    }
  }
  return path;
}

type QRCodeProps = Omit<React.ComponentProps<"svg">, "children" | "values"> & {
  /** The link or text to encode. */
  value: string;
  /** How the squares are drawn. Default "square". */
  variant?: QRVariant;
  /** How much damage it should survive, at least. Default "M", or "H" with a logo. */
  level?: QRLevel;
  /** Shown in the middle. Keep it simple: it covers about a fifth of the width. */
  logo?: React.ReactNode;
  /** The dark colour. */
  color?: string;
  /** The light colour behind it, margin included. */
  background?: string;
  /** What screen readers say. Default "QR code for" and the value. */
  label?: string;
};

function QRCode({
  value,
  variant = "square",
  logo,
  level = logo ? "H" : "M",
  color = "#0a0a0a",
  background = "#ffffff",
  label = `QR code for ${value}`,
  className,
  ...props
}: QRCodeProps) {
  const reduced = useReducedMotionConfig();
  const grid = React.useMemo(() => encodeQR(value, level), [value, level]);
  const size = grid?.length ?? 21;
  // Odd, like the code itself, so that it's centred on whole squares.
  const hole = logo ? Math.floor((size * 0.22) / 2) * 2 + 1 : 0;
  const path = React.useMemo(
    () => (grid ? pathOf(grid, variant, hole) : ""),
    [grid, variant, hole],
  );
  const full = size + QUIET * 2;

  if (!grid) {
    return (
      <p
        role="alert"
        data-slot="qr-code"
        className="grid size-48 place-items-center rounded-lg border p-4 text-center text-sm text-muted-foreground"
      >
        This is too long for a QR code.
      </p>
    );
  }

  return (
    <svg
      data-slot="qr-code"
      role="img"
      aria-label={label}
      viewBox={`${-QUIET} ${-QUIET} ${full} ${full}`}
      shapeRendering={variant === "square" ? "crispEdges" : undefined}
      className={cn("size-48 shrink-0 rounded-lg", className)}
      {...props}
    >
      <rect x={-QUIET} y={-QUIET} width={full} height={full} fill={background} />
      <AnimatePresence initial={false}>
        <motion.g
          key={path}
          initial={{ clipPath: reduced ? "circle(75% at 50% 50%)" : "circle(0% at 50% 50%)" }}
          animate={{ clipPath: "circle(75% at 50% 50%)" }}
          // It stays underneath until the new one has covered it.
          exit={{ opacity: 0, transition: { duration: 0, delay: reduced ? 0 : 0.6 } }}
          transition={{ duration: reduced ? 0 : 0.6, ease: ease.emphasized }}
        >
          <rect x={-QUIET} y={-QUIET} width={full} height={full} fill={background} />
          <path d={path} fill={color} fillRule="evenodd" />
        </motion.g>
      </AnimatePresence>
      {logo && (
        <foreignObject
          x={(size - hole) / 2 + 0.5}
          y={(size - hole) / 2 + 0.5}
          width={hole - 1}
          height={hole - 1}
        >
          <div
            aria-hidden="true"
            style={{ color }}
            className="grid size-full place-items-center [&>img]:size-full [&>img]:object-contain [&>svg]:size-full"
          >
            {logo}
          </div>
        </foreignObject>
      )}
    </svg>
  );
}

type SaveQRCodeOptions = {
  /** Without the extension. Default "qr-code". */
  filename?: string;
  /** SVG stays sharp at any size, such as for print. Default "png". */
  format?: "svg" | "png";
  /** The PNG's width in pixels. Default 1024. */
  size?: number;
};

/** Downloads a QR code that's on the page, from its SVG element. Logos are kept in SVGs only. */
async function saveQRCode(
  svg: SVGSVGElement,
  { filename = "qr-code", format = "png", size = 1024 }: SaveQRCodeOptions = {},
) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(size));
  copy.setAttribute("height", String(size));
  copy.removeAttribute("class");
  // Saved halfway through opening, it should still be whole.
  for (const group of copy.querySelectorAll("g")) group.removeAttribute("style");
  if (format === "png") for (const logo of copy.querySelectorAll("foreignObject")) logo.remove();
  const source = new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" });

  let url = URL.createObjectURL(source);
  if (format === "png") {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas.getContext("2d")?.drawImage(image, 0, 0, size, size);
    URL.revokeObjectURL(url);
    const png = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
    if (!png) throw new Error("The image couldn't be made");
    url = URL.createObjectURL(png);
  }
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.${format}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export {
  encodeQR,
  QRCode,
  type QRCodeProps,
  type QRLevel,
  type QRVariant,
  type SaveQRCodeOptions,
  saveQRCode,
};
