"use client";

import { Button } from "@eira/ui/components/button";
import { Switch } from "@eira/ui/components/switch";
import { Timeline, TimelineItem, type TimelineStatus } from "@eira/ui/components/timeline";
import { Check, Hammer, Package, Rocket, RotateCcw, Search, Truck, X } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Replay({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      <RotateCcw />
      Replay
    </Button>
  );
}

function Order() {
  const [run, setRun] = useState(0);
  return (
    <div className="grid w-full gap-4">
      <Timeline key={run}>
        <TimelineItem
          title="Order placed"
          time="Mon 09:12"
          dateTime="2026-03-02T09:12"
          icon={<Check />}
        >
          Two items, paid by card.
        </TimelineItem>
        <TimelineItem
          title="Packed"
          time="Mon 15:40"
          dateTime="2026-03-02T15:40"
          icon={<Package />}
        >
          Left the warehouse in one box.
        </TimelineItem>
        <TimelineItem
          status="current"
          title="Out for delivery"
          time="Today 08:05"
          dateTime="2026-03-04T08:05"
          icon={<Truck />}
        >
          Arriving between 12:00 and 14:00.
        </TimelineItem>
        <TimelineItem status="upcoming" title="Delivered" />
      </Timeline>
      <div>
        <Replay onClick={() => setRun(run + 1)} />
      </div>
    </div>
  );
}

function Activity() {
  return (
    <Timeline>
      <TimelineItem title="Alex opened the request" time="2h ago">
        “Tighten the spacing on the pricing cards.”
      </TimelineItem>
      <TimelineItem title="Sam left a review" time="1h ago">
        Asked for a darker border in dark mode.
      </TimelineItem>
      <TimelineItem title="Checks passed" time="40m ago" />
      <TimelineItem status="current" title="Waiting for approval" time="Now" />
    </Timeline>
  );
}

function Pipeline() {
  const [fail, setFail] = useState(false);
  const [run, setRun] = useState(0);
  const deploy: TimelineStatus = fail ? "error" : "current";
  return (
    <div className="grid w-full gap-4">
      <Timeline key={`${run}-${fail}`} orientation="horizontal">
        <TimelineItem title="Lint" time="0:12" icon={<Search />} />
        <TimelineItem title="Build" time="1:48" icon={<Hammer />} />
        <TimelineItem title="Test" time="2:31" icon={<Check />}>
          1,026 passed
        </TimelineItem>
        <TimelineItem status={deploy} title="Deploy" icon={fail ? <X /> : <Rocket />}>
          {fail ? "Health check timed out" : "Rolling out to 3 regions"}
        </TimelineItem>
        <TimelineItem status="upcoming" title="Announce" />
      </Timeline>
      <div className="flex flex-wrap items-center gap-4">
        <Replay onClick={() => setRun(run + 1)} />
        <label
          htmlFor="pipeline-fail"
          className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground"
        >
          <Switch id="pipeline-fail" checked={fail} onCheckedChange={setFail} />
          Fail the deploy
        </label>
      </div>
    </div>
  );
}

export function TimelineShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="An order's journey"
        description="Each event fades in after the one before and the line draws itself between them, once, as it scrolls into view. The current marker pulses."
        className="block"
      >
        <Order />
      </Demo>
      <Demo
        title="An activity feed"
        description="Plain dots, no icons. Times sit on the right of each title."
        className="block"
      >
        <Activity />
      </Demo>
      <Demo
        title="Horizontal"
        description='orientation="horizontal" runs left to right and scrolls sideways when it runs out of room. The line is dashed ahead of what&apos;s done; error marks a step that failed.'
        wide
        className="block"
      >
        <Pipeline />
      </Demo>
    </div>
  );
}
