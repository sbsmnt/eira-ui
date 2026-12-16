/**
 * Geometry for the icon generator: Lucide's shapes as path data, and their bounding boxes.
 *
 * Every shape becomes a path, so "draw" traces the same way in every browser (pathLength on
 * circles and rects is uneven across browsers), and parts can be grouped freely.
 */

const fmt = (value) => {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
};

const num = (value) => Number(value ?? 0);

/** One Lucide node ([tag, attributes]) as path data. */
export function toPathData([tag, attrs]) {
  switch (tag) {
    case "path":
      return attrs.d;
    case "circle":
    case "ellipse": {
      const cx = num(attrs.cx);
      const cy = num(attrs.cy);
      const rx = num(attrs.rx ?? attrs.r);
      const ry = num(attrs.ry ?? attrs.r);
      // Starts at the top, like a clock hand, and goes clockwise.
      return `M${fmt(cx)} ${fmt(cy - ry)}a${fmt(rx)} ${fmt(ry)} 0 1 1 0 ${fmt(2 * ry)}a${fmt(rx)} ${fmt(ry)} 0 1 1 0 ${fmt(-2 * ry)}`;
    }
    case "rect": {
      const x = num(attrs.x);
      const y = num(attrs.y);
      const w = num(attrs.width);
      const h = num(attrs.height);
      let rx = attrs.rx === undefined ? num(attrs.ry) : num(attrs.rx);
      let ry = attrs.ry === undefined ? rx : num(attrs.ry);
      rx = Math.min(rx, w / 2);
      ry = Math.min(ry, h / 2);
      if (!rx || !ry) return `M${fmt(x)} ${fmt(y)}h${fmt(w)}v${fmt(h)}h${fmt(-w)}Z`;
      return [
        `M${fmt(x + rx)} ${fmt(y)}`,
        `h${fmt(w - 2 * rx)}`,
        `a${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(rx)} ${fmt(ry)}`,
        `v${fmt(h - 2 * ry)}`,
        `a${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(-rx)} ${fmt(ry)}`,
        `h${fmt(-(w - 2 * rx))}`,
        `a${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(-rx)} ${fmt(-ry)}`,
        `v${fmt(-(h - 2 * ry))}`,
        `a${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(rx)} ${fmt(-ry)}`,
        "Z",
      ].join("");
    }
    case "line":
      return `M${fmt(num(attrs.x1))} ${fmt(num(attrs.y1))}L${fmt(num(attrs.x2))} ${fmt(num(attrs.y2))}`;
    case "polyline":
    case "polygon": {
      const values = attrs.points
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      const points = [];
      for (let i = 0; i < values.length; i += 2)
        points.push(`${fmt(values[i])} ${fmt(values[i + 1])}`);
      return `M${points.join("L")}${tag === "polygon" ? "Z" : ""}`;
    }
    default:
      throw new Error(`Unsupported Lucide shape: ${tag}`);
  }
}

/** Splits path data into commands with their numbers. Arc flags may be written without spaces. */
function tokenize(d) {
  const commands = [];
  const re = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g;
  for (const [, command, rest] of d.matchAll(re)) {
    const args = [];
    if (command.toLowerCase() === "a") {
      // rx ry rotation large-arc sweep x y: the two flags are single digits.
      const src = rest.trim();
      let i = 0;
      const number = /^[\s,]*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/;
      const flag = /^[\s,]*([01])/;
      while (i < src.length && src.slice(i).trim()) {
        for (const kind of ["n", "n", "n", "f", "f", "n", "n"]) {
          const match = (kind === "n" ? number : flag).exec(src.slice(i));
          if (!match) throw new Error(`Bad arc in path: ${d}`);
          args.push(Number(match[1]));
          i += match[0].length;
        }
      }
    } else {
      for (const match of rest.matchAll(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)) {
        args.push(Number(match[0]));
      }
    }
    commands.push({ command, args });
  }
  return commands;
}

const arity = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/** Points along an arc, from the endpoint parameters (SVG spec, F.6.5). */
function arcPoints(x1, y1, rx, ry, phi, large, sweep, x2, y2) {
  if (!rx || !ry) return [[x2, y2]];
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const rad = (phi * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const sign = large === sweep ? -1 : 1;
  const numerator = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const denominator = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const coef = sign * Math.sqrt(Math.max(0, numerator / denominator));
  const cxp = (coef * rx * y1p) / ry;
  const cyp = (-coef * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux, uy, vx, vy) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const theta1 = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let delta = angle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  const points = [];
  const steps = 24;
  for (let i = 1; i <= steps; i++) {
    const t = theta1 + (delta * i) / steps;
    points.push([
      cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin,
      cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos,
    ]);
  }
  return points;
}

/** Sample points along path data, enough for a bounding box and a length estimate. */
export function samplePath(d) {
  const points = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let lastControl = null;
  let lastCommand = "";

  for (const { command, args } of tokenize(d)) {
    const lower = command.toLowerCase();
    const relative = command === lower;
    const n = arity[lower];
    if (lower === "z") {
      points.push([startX, startY]);
      x = startX;
      y = startY;
      lastCommand = "z";
      continue;
    }
    for (let i = 0; i + n <= args.length; i += n) {
      const a = args.slice(i, i + n);
      const ox = relative ? x : 0;
      const oy = relative ? y : 0;
      // A moveto's extra pairs are linetos.
      const kind = lower === "m" && i > 0 ? "l" : lower;
      switch (kind) {
        case "m":
          x = a[0] + ox;
          y = a[1] + oy;
          startX = x;
          startY = y;
          points.push([x, y]);
          lastControl = null;
          break;
        case "l":
          x = a[0] + ox;
          y = a[1] + oy;
          points.push([x, y]);
          lastControl = null;
          break;
        case "h":
          x = a[0] + (relative ? x : 0);
          points.push([x, y]);
          lastControl = null;
          break;
        case "v":
          y = a[0] + (relative ? y : 0);
          points.push([x, y]);
          lastControl = null;
          break;
        case "c":
        case "s":
        case "q":
        case "t": {
          let c1;
          let c2;
          let end;
          if (kind === "c") {
            c1 = [a[0] + ox, a[1] + oy];
            c2 = [a[2] + ox, a[3] + oy];
            end = [a[4] + ox, a[5] + oy];
          } else if (kind === "s") {
            c1 =
              lastControl && "cs".includes(lastCommand)
                ? [2 * x - lastControl[0], 2 * y - lastControl[1]]
                : [x, y];
            c2 = [a[0] + ox, a[1] + oy];
            end = [a[2] + ox, a[3] + oy];
          } else if (kind === "q") {
            c1 = [a[0] + ox, a[1] + oy];
            end = [a[2] + ox, a[3] + oy];
          } else {
            c1 =
              lastControl && "qt".includes(lastCommand)
                ? [2 * x - lastControl[0], 2 * y - lastControl[1]]
                : [x, y];
            end = [a[0] + ox, a[1] + oy];
          }
          const start = [x, y];
          for (let step = 1; step <= 16; step++) {
            const t = step / 16;
            const u = 1 - t;
            if (c2) {
              points.push([
                u ** 3 * start[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * end[0],
                u ** 3 * start[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * end[1],
              ]);
            } else {
              points.push([
                u * u * start[0] + 2 * u * t * c1[0] + t * t * end[0],
                u * u * start[1] + 2 * u * t * c1[1] + t * t * end[1],
              ]);
            }
          }
          lastControl = c2 ?? c1;
          [x, y] = end;
          break;
        }
        case "a": {
          const end = [a[5] + ox, a[6] + oy];
          points.push(...arcPoints(x, y, a[0], a[1], a[2], a[3], a[4], end[0], end[1]));
          [x, y] = end;
          lastControl = null;
          break;
        }
      }
      lastCommand = kind;
    }
  }
  return points;
}

/** Bounding box of path data: { x0, y0, x1, y1, cx, cy, w, h }. */
export function bbox(d) {
  return boxOf(samplePath(d));
}

export function boxOf(points) {
  let x0 = Number.POSITIVE_INFINITY;
  let y0 = Number.POSITIVE_INFINITY;
  let x1 = Number.NEGATIVE_INFINITY;
  let y1 = Number.NEGATIVE_INFINITY;
  for (const [px, py] of points) {
    x0 = Math.min(x0, px);
    y0 = Math.min(y0, py);
    x1 = Math.max(x1, px);
    y1 = Math.max(y1, py);
  }
  return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

/** Bounding box of several boxes. */
export function union(boxes) {
  return boxOf(
    boxes.flatMap((b) => [
      [b.x0, b.y0],
      [b.x1, b.y1],
    ]),
  );
}

/** Approximate length of path data. */
export function pathLength(d) {
  const points = samplePath(d);
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return length;
}

export { fmt };
