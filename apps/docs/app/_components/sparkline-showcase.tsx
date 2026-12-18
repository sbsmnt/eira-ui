"use client";

import { Button } from "@eira/ui/components/button";
import { Sparkline } from "@eira/ui/components/sparkline";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@eira/ui/components/table";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const days = Array.from({ length: 14 }, (_, i) => `June ${i + 1}`);

/** Made-up numbers that change with the seed. */
const series = (seed: number) =>
  days.map((_, i) =>
    Math.round(420 + Math.sin(i * 0.8 + seed) * 90 + i * 14 + ((i * seed) % 5) * 9),
  );

function Orders() {
  const [seed, setSeed] = useState(1);
  const data = series(seed);
  return (
    <div className="grid w-full max-w-sm gap-6">
      <div className="grid gap-3 rounded-xl border bg-surface p-5">
        <div>
          <p className="text-sm text-muted-foreground">Orders, last 14 days</p>
          <p className="text-2xl font-semibold tabular-nums">{data.at(-1)}</p>
        </div>
        <Sparkline
          data={data}
          smooth
          interactive
          pointLabels={days}
          label="Orders"
          className="h-14"
        />
      </div>
      <Button
        size="sm"
        variant="outline"
        className="justify-self-start"
        onClick={() => setSeed((value) => value + 1)}
      >
        New data
      </Button>
    </div>
  );
}

const shares = [
  { name: "Northwind", price: 48.2, data: [41, 42, 40, 43, 45, 44, 46, 48.2] },
  { name: "Bluebird", price: 17.9, data: [22, 21.5, 21.8, 20, 19.2, 19.6, 18.4, 17.9] },
  { name: "Cedar & Co", price: 103.5, data: [98, 101, 99, 104, 102, 105, 101, 103.5] },
];

const variants = [
  { title: "Line", node: <Sparkline variant="line" data={[5, 9, 6, 12, 10, 15, 13, 18]} /> },
  { title: "Smooth area", node: <Sparkline smooth data={[5, 9, 6, 12, 10, 15, 13, 18]} /> },
  {
    title: "Bars, some below zero",
    node: <Sparkline variant="bar" data={[4, 7, -3, 5, 9, -5, -2, 6, 8, 11]} />,
  },
  {
    title: "A goal, with low and high marked",
    node: (
      <Sparkline
        variant="line"
        data={[8, 11, 7, 12, 15, 13, 18, 16]}
        reference={14}
        showExtremes
        color="var(--color-chart-2)"
      />
    ),
  },
];

export function SparklineShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="With each value"
        description="Point at the line, or focus it and use the arrow keys, to read each day. New data moves the line to its new shape."
      >
        <Orders />
      </Demo>
      <Demo
        title="In a table"
        description="With tone set to auto, a rise is green and a fall is red."
        className="block"
      >
        <Table aria-label="Share prices">
          <TableHeader>
            <TableRow>
              <TableHead>Company</TableHead>
              <TableHead>Last 8 weeks</TableHead>
              <TableHead className="text-right">Price</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shares.map(({ name, price, data }) => (
              <TableRow key={name}>
                <TableCell className="font-medium">{name}</TableCell>
                <TableCell>
                  <Sparkline
                    variant="line"
                    tone="auto"
                    data={data}
                    label={`${name} share price`}
                    className="h-6 w-28"
                  />
                </TableCell>
                <TableCell className="text-right tabular-nums">{price.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Demo>
      <Demo title="Kinds" description="Lines, areas and bars, with an optional goal line.">
        <div className="grid w-full gap-x-10 gap-y-8 sm:grid-cols-2">
          {variants.map(({ title, node }) => (
            <div key={title} className="grid gap-3">
              <p className="text-sm text-muted-foreground">{title}</p>
              {node}
            </div>
          ))}
        </div>
      </Demo>
    </div>
  );
}
