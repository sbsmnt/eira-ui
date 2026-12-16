"use client";

import { Button } from "@eira/ui/components/button";
import { spring } from "@eira/ui/lib/motion";
import { Moon, Sun } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("eira-theme", next ? "dark" : "light");
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="overflow-hidden"
    >
      <span className="grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
        <AnimatePresence initial={false}>
          {dark !== null && (
            <motion.span
              key={dark ? "moon" : "sun"}
              initial={{ y: 16, rotate: -90, opacity: 0 }}
              animate={{ y: 0, rotate: 0, opacity: 1 }}
              exit={{ y: -16, rotate: 90, opacity: 0 }}
              transition={spring.snappy}
              className="grid place-items-center"
            >
              {dark ? <Moon /> : <Sun />}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </Button>
  );
}
