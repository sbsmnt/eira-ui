"use client";

import { MotionConfig } from "motion/react";

/** App-wide Motion settings: animations respect the OS reduced-motion preference. */
export function Providers({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
