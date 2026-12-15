type Point = { x: number; y: number };

/** Samples a CSS `linear()` or `cubic-bezier()` easing into progress-over-time points. */
export function sampleEasing(easing: string): Point[] {
  const inner = easing.slice(easing.indexOf("(") + 1, easing.lastIndexOf(")"));

  if (easing.startsWith("cubic-bezier")) {
    const [x1, y1, x2, y2] = inner.split(",").map(Number) as [number, number, number, number];
    const bezier = (t: number, a: number, b: number) =>
      3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
    return Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      return { x: bezier(t, x1, x2), y: bezier(t, y1, y2) };
    });
  }

  // linear(): "value [position%]" stops; missing positions are spread evenly between neighbours.
  const stops = inner.split(",").map((part) => {
    const [value, position] = part.trim().split(/\s+/);
    return { y: Number(value), x: position ? Number.parseFloat(position) / 100 : undefined };
  });
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (first && first.x === undefined) first.x = 0;
  if (last && last.x === undefined) last.x = 1;
  for (let i = 1; i < stops.length - 1; i++) {
    const stop = stops[i];
    if (!stop || stop.x !== undefined) continue;
    const prev = stops[i - 1]?.x ?? 0;
    let next = i + 1;
    while (stops[next]?.x === undefined) next++;
    const nextX = stops[next]?.x ?? 1;
    stop.x = prev + (nextX - prev) / (next - i + 1);
  }
  return stops.map((stop) => ({ x: stop.x ?? 0, y: stop.y }));
}

export function EasingCurve({ easing, label }: { easing: string; label: string }) {
  const points = sampleEasing(easing);
  const width = 160;
  const height = 96;
  const yMin = -0.1;
  const yMax = 1.3;
  const toSvg = ({ x, y }: Point) =>
    `${(x * width).toFixed(1)},${(height - ((y - yMin) / (yMax - yMin)) * height).toFixed(1)}`;
  const targetY = height - ((1 - yMin) / (yMax - yMin)) * height;

  return (
    <figure className="grid gap-1">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-24 w-40 overflow-visible"
        role="img"
        aria-label={`${label} easing curve`}
      >
        <line
          x1="0"
          x2={width}
          y1={targetY}
          y2={targetY}
          className="stroke-border"
          strokeDasharray="3 3"
        />
        <polyline
          points={points.map(toSvg).join(" ")}
          fill="none"
          className="stroke-primary"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  );
}
