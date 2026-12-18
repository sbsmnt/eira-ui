"use client";

import { Button } from "@eira/ui/components/button";
import { type LogEntry, LogViewer } from "@eira/ui/components/log-viewer";
import { useEffect, useState } from "react";
import { Demo } from "~/app/_components/demo";

// What a terminal sends for a colour: \x1b[32m is green, and \x1b[0m goes back to normal.
const build = [
  "\x1b[2m$\x1b[0m \x1b[1mpnpm build\x1b[0m",
  "\x1b[36m→ Building\x1b[0m for production…",
  "\x1b[34mINFO\x1b[0m  Loaded settings from \x1b[4mapp.config.ts\x1b[0m",
  "\x1b[34mINFO\x1b[0m  Found 48 routes",
  "\x1b[32m✓\x1b[0m Compiled \x1b[1mhome\x1b[0m in \x1b[33m184ms\x1b[0m",
  "\x1b[32m✓\x1b[0m Compiled \x1b[1mcheckout\x1b[0m in \x1b[33m231ms\x1b[0m",
  "\x1b[33mWARN\x1b[0m  Image \x1b[35mhero.png\x1b[0m is 2.4 MB, which will load slowly",
  "\x1b[32m✓\x1b[0m Compiled \x1b[1maccount\x1b[0m in \x1b[33m97ms\x1b[0m",
  "\x1b[31mERROR\x1b[0m Can't find module \x1b[36m'./price-list'\x1b[0m",
  "        \x1b[2mat src/pages/orders.tsx:12:24\x1b[0m",
  "\x1b[34mINFO\x1b[0m  Trying again without the cache",
  "\x1b[32m✓\x1b[0m Compiled \x1b[1morders\x1b[0m in \x1b[33m312ms\x1b[0m",
  "\x1b[42m\x1b[1m DONE \x1b[0m 48 routes built in 3.2s, with \x1b[33m1 warning\x1b[0m",
];

const paths = ["/api/orders", "/api/cart", "/api/products?page=2", "/api/session", "/health"];

/** A made-up request, different for each number. */
function request(n: number): LogEntry {
  const path = paths[(n * 7) % paths.length];
  const ms = 12 + ((n * 37) % 180);
  const time = new Date(Date.UTC(2026, 5, 1, 9, 0, 0, n * 730));
  if (n % 23 === 11) return { time, level: "error", text: `GET ${path} 500 after ${ms * 20}ms` };
  if (n % 9 === 5) return { time, level: "warn", text: `GET ${path} 200 was slow: ${ms * 9}ms` };
  if (n % 4 === 2) return { time, level: "debug", text: `cache miss for ${path}` };
  return { time, level: "info", text: `GET ${path} 200 in ${ms}ms` };
}

function Live() {
  const [lines, setLines] = useState(() => Array.from({ length: 60 }, (_, n) => request(n)));
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () => setLines((current) => [...current, request(current.length)]),
      350,
    );
    return () => clearInterval(timer);
  }, [running]);
  return (
    <div className="grid w-full gap-4">
      <LogViewer label="API server" lines={lines} height={320} />
      <Button
        size="sm"
        variant="outline"
        className="justify-self-start"
        onClick={() => setRunning(!running)}
      >
        {running ? "Pause" : "Start"}
      </Button>
    </div>
  );
}

const many = Array.from({ length: 50_000 }, (_, n) => request(n));

export function LogViewerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Output from a build"
        description="Colours from the terminal are kept. Errors and warnings are picked out from the words in each line; press their counts to see only those."
        className="block"
      >
        <LogViewer label="Build output" lines={build} height={340} />
      </Demo>
      <Demo
        title="As it happens"
        description="Press Start. It stays at the newest line until you scroll up, then counts what you've missed."
        className="block"
      >
        <Live />
      </Demo>
      <Demo
        title="50,000 lines"
        description="Only the lines in view are drawn, and searching still looks through them all."
        className="block"
      >
        <LogViewer label="Yesterday's requests" lines={many} follow={false} height={280} />
      </Demo>
    </div>
  );
}
