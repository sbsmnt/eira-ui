"use client";

import { Button } from "@eira/ui/components/button";
import { Gauge } from "@eira/ui/components/gauge";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Demo } from "~/app/_components/demo";

function Server() {
  const [cpu, setCpu] = useState(38);
  const [latency, setLatency] = useState(240);
  const [disk, setDisk] = useState(0.71);
  const [live, setLive] = useState(true);

  // A pretend server that reports every couple of seconds.
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => {
      setCpu((value) => Math.round(Math.min(98, Math.max(4, value + (Math.random() - 0.45) * 30))));
    }, 2200);
    return () => clearInterval(timer);
  }, [live]);

  return (
    <div className="grid w-full gap-6">
      <div className="grid gap-8 sm:grid-cols-3">
        <Gauge
          label="CPU"
          value={cpu / 100}
          max={1}
          format={{ style: "percent" }}
          zones={[
            { upTo: 0.6, tone: "good" },
            { upTo: 0.85, tone: "warn" },
            { upTo: 1, tone: "bad" },
          ]}
          className="justify-self-center"
        />
        <Gauge
          label="Response time"
          value={latency}
          max={1000}
          format={{ style: "unit", unit: "millisecond", unitDisplay: "short" }}
          zones={[
            { upTo: 300, tone: "good", name: "Fast" },
            { upTo: 700, tone: "warn", name: "Slow" },
            { upTo: 1000, tone: "bad", name: "Too slow" },
          ]}
          className="justify-self-center"
        />
        <Gauge
          label="Disk used"
          value={disk}
          max={1}
          format={{ style: "percent" }}
          className="justify-self-center"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setLatency(Math.round(80 + Math.random() * 880));
            setDisk(Math.round((0.2 + Math.random() * 0.78) * 100) / 100);
          }}
        >
          <RefreshCw aria-hidden="true" />
          New reading
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setLive((value) => !value)}>
          {live ? "Pause CPU" : "Resume CPU"}
        </Button>
      </div>
    </div>
  );
}

export function GaugeShowcase() {
  return (
    <div className="grid gap-6">
      <Demo
        title="Server health"
        description="The arc fills and the needle swings in when it scrolls into view, then from reading to reading. zones colour the track, and the fill takes the colour of the zone it's in. CPU updates itself; New reading changes the others."
      >
        <Server />
      </Demo>
    </div>
  );
}
