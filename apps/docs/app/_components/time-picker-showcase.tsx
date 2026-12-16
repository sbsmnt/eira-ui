"use client";

import { Label } from "@eira/ui/components/label";
import { TimePicker } from "@eira/ui/components/time-picker";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function duration(from: string | null, to: string | null) {
  if (!from || !to) return null;
  const minutes = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  };
  const diff = minutes(to) - minutes(from);
  if (diff <= 0) return "Ends before it starts";
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return `${h ? `${h} h ` : ""}${m ? `${m} min` : ""}`.trim();
}

function Booking() {
  const [from, setFrom] = useState<string | null>("09:00");
  const [to, setTo] = useState<string | null>("10:30");
  const length = duration(from, to);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label id="booking-from">From</Label>
          <TimePicker
            label="From"
            hourCycle={24}
            minuteStep={15}
            value={from}
            onValueChange={setFrom}
          />
        </div>
        <div className="grid gap-1.5">
          <Label id="booking-to">To</Label>
          <TimePicker
            label="To"
            hourCycle={24}
            minuteStep={15}
            value={to}
            onValueChange={setTo}
            invalid={length === "Ends before it starts"}
          />
        </div>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {length ?? "Pick both times."}
      </p>
    </div>
  );
}

function Alarm() {
  const [time, setTime] = useState<string | null>("07:30");
  return (
    <div className="grid gap-3">
      <TimePicker
        label="Alarm"
        hourCycle={12}
        minuteStep={5}
        value={time}
        onValueChange={setTime}
      />
      <p className="text-sm text-muted-foreground">
        Value: <code className="font-mono text-foreground">{time ?? "null"}</code>
      </p>
    </div>
  );
}

export function TimePickerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="A booking"
        description="Type the digits, or use the arrow keys: Up and Down change a part, Left and Right move between them. Digits roll as they change. The clock opens columns to pick from, in 15-minute steps here."
        className="block"
      >
        <Booking />
      </Demo>
      <Demo
        title="12-hour clock"
        description="hourCycle={12} adds AM/PM; press A or P to switch. The value stays on a 24-hour clock either way."
        className="block"
      >
        <Alarm />
      </Demo>
      <Demo
        title="Empty and disabled"
        description="Empty parts show dashes until they're filled."
        className="flex-wrap"
      >
        <TimePicker label="Reminder" hourCycle={24} />
        <TimePicker label="Locked" hourCycle={24} defaultValue="12:00" disabled />
      </Demo>
    </div>
  );
}
