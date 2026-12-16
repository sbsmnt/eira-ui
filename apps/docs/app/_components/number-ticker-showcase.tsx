"use client";

import { Button } from "@eira/ui/components/button";
import { NumberTicker } from "@eira/ui/components/number-ticker";
import { Minus, Plus, Shuffle } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const currency = { style: "currency", currency: "EUR" } as const;
const percent = { style: "percent", maximumFractionDigits: 1 } as const;
const compact = { notation: "compact", maximumFractionDigits: 1 } as const;

function Revenue() {
  const [stats, setStats] = useState({ revenue: 48210.5, rate: 0.124, visitors: 18_400 });
  const shuffle = () =>
    setStats({
      revenue: Math.round((20_000 + Math.random() * 80_000) * 100) / 100,
      rate: Math.round(Math.random() * 300) / 1000,
      visitors: Math.round(1000 + Math.random() * 2_000_000),
    });
  return (
    <div className="grid w-full gap-4">
      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Revenue",
            node: <NumberTicker value={stats.revenue} locale="en-IE" format={currency} />,
          },
          {
            label: "Conversion",
            node: <NumberTicker value={stats.rate} locale="en-IE" format={percent} />,
          },
          {
            label: "Visitors",
            node: <NumberTicker value={stats.visitors} locale="en-IE" format={compact} />,
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border bg-background p-4">
            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{stat.node}</dd>
          </div>
        ))}
      </dl>
      <div>
        <Button variant="outline" size="sm" onClick={shuffle}>
          <Shuffle />
          New numbers
        </Button>
      </div>
    </div>
  );
}

function Counter() {
  const [count, setCount] = useState(9);
  return (
    <div className="flex items-center gap-4">
      <Button
        variant="outline"
        size="icon"
        aria-label="Decrease"
        onClick={() => setCount(count - 1)}
      >
        <Minus />
      </Button>
      <output aria-live="polite" className="min-w-16 text-center text-4xl font-semibold">
        <NumberTicker value={count} />
      </output>
      <Button
        variant="outline"
        size="icon"
        aria-label="Increase"
        onClick={() => setCount(count + 1)}
      >
        <Plus />
      </Button>
    </div>
  );
}

function Locales() {
  const [value, setValue] = useState(1234567.89);
  return (
    <div className="grid w-full gap-3">
      <ul className="grid gap-2 font-medium">
        {[
          { locale: "en-US", format: { style: "currency", currency: "USD" } as const },
          { locale: "de-DE", format: { style: "currency", currency: "EUR" } as const },
          { locale: "ja-JP", format: { style: "currency", currency: "JPY" } as const },
          { locale: "en-IN", format: {} },
        ].map((row) => (
          <li key={row.locale} className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-xs text-muted-foreground">{row.locale}</span>
            <NumberTicker
              value={value}
              locale={row.locale}
              format={row.format}
              className="text-lg"
            />
          </li>
        ))}
      </ul>
      <div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setValue(Math.round(Math.random() * 9_999_999_99) / 100)}
        >
          <Shuffle />
          New number
        </Button>
      </div>
    </div>
  );
}

export function NumberTickerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="A dashboard"
        description="Each digit is a reel that springs to its new place, so small changes roll a little and big ones roll a lot. Currency, percent and compact formats all work."
        wide
        className="block"
      >
        <Revenue />
      </Demo>
      <Demo
        title="A counter"
        description="Going from 9 to 10 slides the new digit in; going back slides it out."
        className="block"
      >
        <Counter />
      </Demo>
      <Demo
        title="Any locale"
        description="Formatted with Intl.NumberFormat, so separators, symbols and grouping follow the locale. Separators stay put while digits roll."
        className="block"
      >
        <Locales />
      </Demo>
    </div>
  );
}
