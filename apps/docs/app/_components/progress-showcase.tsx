"use client";

import { Button } from "@eira/ui/components/button";
import { Progress, ProgressCircle } from "@eira/ui/components/progress";
import { Check, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Demo } from "~/app/_components/demo";

const files = 12;

function Upload() {
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (done >= files) {
      setRunning(false);
      return;
    }
    // Uneven steps, like a real upload.
    const timer = window.setTimeout(
      () => setDone((count) => Math.min(count + 1 + Math.round(Math.random()), files)),
      300 + Math.random() * 500,
    );
    return () => window.clearTimeout(timer);
  }, [running, done]);

  return (
    <div className="grid w-full gap-3">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span id="upload-label" className="font-medium">
          {done === files ? "Upload complete" : "Uploading photos"}
        </span>
        <span className="text-muted-foreground tabular-nums">
          {done} of {files}
        </span>
      </div>
      <Progress
        value={done}
        max={files}
        aria-labelledby="upload-label"
        getValueLabel={(value, max) => `${value} of ${max} photos`}
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => setRunning(true)} disabled={running || done === files}>
          <Play /> {done === 0 ? "Start" : "Resume"}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setRunning(false)} disabled={!running}>
          Pause
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setRunning(false);
            setDone(0);
          }}
          disabled={done === 0}
        >
          <RotateCcw /> Reset
        </Button>
      </div>
    </div>
  );
}

const steps = [0, 25, 60, 100];

function Rings() {
  const [step, setStep] = useState(1);
  const value = steps[step] ?? 0;
  return (
    <div className="grid w-full gap-5">
      <div className="flex flex-wrap items-center gap-6">
        <ProgressCircle
          value={value}
          size={56}
          strokeWidth={5}
          showValue
          aria-label="Storage used"
        />
        <ProgressCircle
          value={value}
          size={56}
          strokeWidth={5}
          aria-label="Setup"
          indicatorClassName={value === 100 ? "text-emerald-500" : undefined}
        >
          {value === 100 ? <Check className="size-5 text-emerald-500" /> : `${value}%`}
        </ProgressCircle>
        <ProgressCircle size={56} strokeWidth={5} aria-label="Loading" />
        <ProgressCircle value={value} size={24} strokeWidth={3} aria-label="Small" />
      </div>
      <div className="flex flex-wrap gap-2">
        {steps.map((option, index) => (
          <Button
            key={option}
            size="sm"
            variant={index === step ? "secondary" : "ghost"}
            onClick={() => setStep(index)}
          >
            {option}%
          </Button>
        ))}
      </div>
    </div>
  );
}

export function ProgressShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Bar"
        description="The bar glides to each new value with a spring. Screen readers hear the value, here as “7 of 12 photos”."
      >
        <Upload />
      </Demo>
      <Demo
        title="Ring"
        description="Shows the value, or anything else, in the middle. Without a value, a segment spins round."
      >
        <Rings />
      </Demo>
      <Demo
        title="Indeterminate and sizes"
        description="Leave value out while the amount isn't known yet: a segment sweeps across. Under reduced motion, the track pulses instead."
        className="grid gap-4"
        wide
      >
        <Progress aria-label="Loading" size="sm" />
        <Progress value={40} aria-label="40% small" size="sm" />
        <Progress value={65} aria-label="65% medium" />
        <Progress value={90} aria-label="90% large" size="lg" />
      </Demo>
    </div>
  );
}
