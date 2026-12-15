"use client";

import { Button } from "@eira/ui/components/button";
import { spring } from "@eira/ui/lib/motion";
import { type ThemeConfig, type ThemeTokens, toCss } from "@eira/ui/theme/generate";
import { Check, Copy, Link2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { SegmentedControl } from "./controls";

type Format = "css" | "config";

function CopyButton({
  label,
  getText,
  icon,
}: {
  label: string;
  getText: () => string;
  icon: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(getText());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Button size="sm" variant="outline" onClick={copy} className="min-w-32">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={copied ? "copied" : "idle"}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={spring.snappy}
          className="inline-flex items-center gap-1.5"
        >
          {copied ? <Check /> : icon}
          {copied ? "Copied" : label}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

export function ExportPanel({
  theme,
  config,
  getShareUrl,
}: {
  theme: ThemeTokens;
  config: ThemeConfig;
  /** The link to the current settings; the address bar can lag behind while controls move. */
  getShareUrl: () => string;
}) {
  const [format, setFormat] = useState<Format>("css");
  const text = format === "css" ? toCss(theme) : `${JSON.stringify(config, null, 2)}\n`;

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-56">
          <SegmentedControl
            label="Export"
            value={format}
            onChange={setFormat}
            options={[
              { value: "css", label: "CSS" },
              { value: "config", label: "Config" },
            ]}
          />
        </div>
        <div className="flex gap-2">
          <CopyButton label="Copy link" icon={<Link2 />} getText={getShareUrl} />
          <CopyButton
            label={format === "css" ? "Copy CSS" : "Copy config"}
            icon={<Copy />}
            getText={() => text}
          />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        {format === "css"
          ? "To ship this theme, paste it over the :root and .dark blocks in packages/ui/src/styles/eira.css, set defaultThemeConfig to the Config export (a test checks they match), then run pnpm registry:build."
          : "Use as defaultThemeConfig, or add it to themePresets, in packages/ui/src/theme/generate.ts."}
      </p>
      <pre className="max-h-80 overflow-auto rounded-lg border bg-muted p-4 font-mono text-xs leading-relaxed">
        <code>{text}</code>
      </pre>
    </section>
  );
}
