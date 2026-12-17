"use client";

import { useReducedMotionConfig } from "motion/react";
import type * as React from "react";
import { Button } from "@/components/ui/button";

/**
 * A burst of confetti, for a win worth celebrating.
 *
 *   <ConfettiButton onClick={finish}>Finish setup</ConfettiButton>
 *   confetti({ origin: element, count: 120 });
 *   confetti({ origin: { x: 0.5, y: 0.3 }, spread: 360 });
 *
 * Pieces fly out from `origin` (an element, or a point as fractions of the window), tumble
 * as they fall and fade away. It draws on one canvas over the page that ignores the pointer
 * and screen readers, and removes itself when the last piece is gone. Colours default to the
 * theme's primary plus a bright palette. `confetti` returns a promise that settles once done.
 *
 * Nothing flies for people who ask for reduced motion: ConfettiButton checks their setting,
 * and so should anyone calling `confetti` directly (see `prefersReducedMotion`).
 */

type ConfettiOptions = {
  /** Where it bursts from: an element's centre, or a point as 0–1 fractions of the window. */
  origin?: Element | { x: number; y: number };
  /** How many pieces. Default 90. */
  count?: number;
  /** The direction to throw, in degrees: 90 is straight up. Default 90. */
  angle?: number;
  /** How wide the throw is, in degrees. Default 70; 360 bursts every way. */
  spread?: number;
  /** How fast the pieces leave, in pixels a frame. Default 14. */
  velocity?: number;
  colors?: string[];
};

const palette = ["#f43f5e", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#14b8a6"];

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  tilt: number;
  tiltSpeed: number;
  size: number;
  color: string;
  round: boolean;
  life: number;
};

/** True when the person has asked their system for less motion. */
function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function themeColor() {
  if (typeof document === "undefined") return null;
  const probe = document.createElement("span");
  probe.style.color = "var(--primary)";
  probe.style.display = "none";
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color && color !== "rgba(0, 0, 0, 0)" ? color : null;
}

function confetti({
  origin = { x: 0.5, y: 0.5 },
  count = 90,
  angle = 90,
  spread = 70,
  velocity = 14,
  colors,
}: ConfettiOptions = {}): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return Promise.resolve();

  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.slot = "confetti";
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: `${width}px`,
    height: `${height}px`,
    pointerEvents: "none",
    zIndex: "2147483647",
  });
  document.body.append(canvas);
  context.scale(ratio, ratio);

  let start = { x: width / 2, y: height / 2 };
  if (origin instanceof Element) {
    const box = origin.getBoundingClientRect();
    start = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  } else {
    start = { x: origin.x * width, y: origin.y * height };
  }

  const theme = themeColor();
  const choices = colors ?? (theme ? [theme, theme, ...palette] : palette);
  const pieces: Piece[] = Array.from({ length: count }, () => {
    const direction = ((angle + (Math.random() - 0.5) * spread) * Math.PI) / 180;
    const speed = velocity * (0.55 + Math.random() * 0.6);
    return {
      x: start.x,
      y: start.y,
      vx: Math.cos(direction) * speed,
      vy: -Math.sin(direction) * speed,
      spin: Math.random() * Math.PI * 2,
      tilt: Math.random() * Math.PI * 2,
      tiltSpeed: 0.08 + Math.random() * 0.12,
      size: 6 + Math.random() * 5,
      color: choices[Math.floor(Math.random() * choices.length)] ?? "#3b82f6",
      round: Math.random() < 0.3,
      life: 1,
    };
  });

  return new Promise((resolve) => {
    let last = performance.now();
    const frame = () => {
      // Steps are measured in 60fps frames, so it moves at the same speed on any screen.
      const now = performance.now();
      const step = Math.max(0, Math.min(3, (now - last) / (1000 / 60)));
      last = now;
      context.clearRect(0, 0, width, height);
      let alive = 0;
      for (const piece of pieces) {
        if (piece.life <= 0) continue;
        piece.vx *= 0.985 ** step;
        piece.vy = piece.vy * 0.985 ** step + 0.32 * step;
        piece.x += piece.vx * step + Math.sin(piece.tilt) * 0.6;
        piece.y += piece.vy * step;
        piece.tilt += piece.tiltSpeed * step;
        piece.spin += 0.05 * step;
        // Fade out over the last stretch of the fall, or once off screen.
        if (piece.vy > 0) piece.life -= 0.008 * step;
        if (piece.y > height + 20) piece.life = 0;
        if (piece.life <= 0) continue;
        alive++;
        context.save();
        context.globalAlpha = Math.min(1, piece.life * 2);
        context.translate(piece.x, piece.y);
        context.rotate(piece.spin);
        // Squashing one axis by the tilt makes the piece look like it's tumbling.
        context.scale(1, Math.cos(piece.tilt));
        context.fillStyle = piece.color;
        if (piece.round) {
          context.beginPath();
          context.arc(0, 0, piece.size / 2.4, 0, Math.PI * 2);
          context.fill();
        } else context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
        context.restore();
      }
      if (alive) requestAnimationFrame(frame);
      else {
        canvas.remove();
        resolve();
      }
    };
    requestAnimationFrame(frame);
  });
}

type ConfettiButtonProps = React.ComponentProps<typeof Button> & {
  /** Options for the burst; its origin is the button. */
  confettiOptions?: Omit<ConfettiOptions, "origin">;
};

function ConfettiButton({ onClick, confettiOptions, ...props }: ConfettiButtonProps) {
  const reduced = useReducedMotionConfig();
  return (
    <Button
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !reduced)
          void confetti({ ...confettiOptions, origin: event.currentTarget });
      }}
    />
  );
}

export type { ConfettiButtonProps, ConfettiOptions };
export { ConfettiButton, confetti, prefersReducedMotion };
