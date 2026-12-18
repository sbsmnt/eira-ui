"use client";

import type { DateRange } from "@eira/ui/components/calendar";
import { DatePicker, DateRangePicker, rangePresets } from "@eira/ui/components/date-picker";
import { Field, FieldDescription, FieldLabel } from "@eira/ui/components/field";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function DueDemo() {
  const [due, setDue] = useState<Date | null>(null);
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Due date</FieldLabel>
      <DatePicker
        value={due}
        onValueChange={setDue}
        clearable
        calendarProps={{ disabled: (date) => date.getDay() === 0 || date.getDay() === 6 }}
      />
      <FieldDescription>Weekdays only.</FieldDescription>
    </Field>
  );
}

function StayDemo() {
  const [stay, setStay] = useState<DateRange>({});
  const [today] = useState(() => new Date());
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Check-in and check-out</FieldLabel>
      <DateRangePicker
        value={stay}
        onValueChange={setStay}
        clearable
        calendarProps={{ minDate: today }}
      />
    </Field>
  );
}

function ReportDemo() {
  const [period, setPeriod] = useState<DateRange>({});
  const [today] = useState(() => new Date());
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Report period</FieldLabel>
      <DateRangePicker
        value={period}
        onValueChange={setPeriod}
        presets={rangePresets}
        months={2}
        clearable
        calendarProps={{ maxDate: today }}
      />
    </Field>
  );
}

export function DatePickerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Date"
        description="The calendar opens on the chosen day, with focus on it, and closes once you pick. The clear button pops in when there's a value. It takes its label from the Field."
      >
        <DueDemo />
      </Demo>
      <Demo
        title="Range"
        description="Stays open until both ends are chosen, then shows the range compactly, such as Dec 14 – 18, 2026."
      >
        <StayDemo />
      </Demo>
      <Demo
        title="Presets and two months"
        description="Common ranges are one click away, and two months sit side by side where there's room. Use the ready-made presets or list your own."
      >
        <ReportDemo />
      </Demo>
    </div>
  );
}
