"use client";

import { Calendar, type DateRange } from "@eira/ui/components/calendar";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const locales = [
  ["en-US", "English (US)"],
  ["en-GB", "English (UK)"],
  ["pt-PT", "Português"],
  ["ja-JP", "日本語"],
] as const;

function SingleDemo() {
  const [date, setDate] = useState<Date | null>(null);
  const [locale, setLocale] = useState<string>("en-US");
  return (
    <div className="grid justify-items-start gap-4">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={locale}
        onValueChange={(next) => next && setLocale(next)}
        aria-label="Language"
      >
        {locales.map(([value, label]) => (
          <ToggleGroupItem key={value} value={value}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Calendar
        locale={locale}
        selected={date}
        onSelect={setDate}
        className="rounded-lg border bg-surface shadow-xs"
      />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {date
          ? new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(date)
          : "No day chosen"}
      </p>
    </div>
  );
}

function RangeDemo() {
  const [range, setRange] = useState<DateRange>({});
  const [today] = useState(() => new Date());
  const nights =
    range.from && range.to
      ? Math.round((range.to.getTime() - range.from.getTime()) / 86_400_000)
      : 0;
  return (
    <div className="grid justify-items-start gap-4">
      <Calendar
        mode="range"
        selected={range}
        onSelect={setRange}
        minDate={today}
        className="rounded-lg border bg-surface shadow-xs"
      />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {range.from && range.to
          ? `${nights} ${nights === 1 ? "night" : "nights"}`
          : range.from
            ? "Now pick the last day"
            : "Pick the first day"}
      </p>
    </div>
  );
}

export function CalendarShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Pick a day"
        description="Months slide in from the side you're heading to, and the selection slides to the new day. Use the arrow keys, Page Up and Page Down. Month names, weekday names and the first day of the week follow the locale."
      >
        <SingleDemo />
      </Demo>
      <Demo
        title="Pick a range"
        description="After the first day, the range fills in as you point at the last one, either side of it. Days before today are ruled out with minDate."
      >
        <RangeDemo />
      </Demo>
    </div>
  );
}
