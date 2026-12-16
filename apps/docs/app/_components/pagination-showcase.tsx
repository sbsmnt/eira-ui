"use client";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  paginationRange,
} from "@eira/ui/components/pagination";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Pages({
  page,
  pageCount,
  siblings,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  siblings?: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious disabled={page === 1} onClick={() => onPageChange(page - 1)} />
        </PaginationItem>
        {paginationRange({ page, pageCount, siblings }).map((item) =>
          typeof item === "number" ? (
            <PaginationItem key={item}>
              <PaginationLink isActive={item === page} onClick={() => onPageChange(item)}>
                {item}
              </PaginationLink>
            </PaginationItem>
          ) : (
            <PaginationItem key={item}>
              <PaginationEllipsis />
            </PaginationItem>
          ),
        )}
        <PaginationItem>
          <PaginationNext disabled={page === pageCount} onClick={() => onPageChange(page + 1)} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

function ResultsDemo() {
  const [page, setPage] = useState(1);
  const perPage = 4;
  const total = 77;
  const pageCount = Math.ceil(total / perPage);
  const first = (page - 1) * perPage + 1;
  const last = Math.min(page * perPage, total);

  return (
    <div className="grid w-full gap-4">
      <ul className="grid gap-2">
        {Array.from({ length: last - first + 1 }, (_, index) => first + index).map((n) => (
          <li
            key={n}
            className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
          >
            <span>Invoice #{String(1000 + n)}</span>
            <span className="text-muted-foreground tabular-nums">€{((n * 37) % 400) + 20}.00</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {first}–{last} of {total}
        </p>
        <Pages page={page} pageCount={pageCount} onPageChange={setPage} />
      </div>
    </div>
  );
}

function CompactDemo() {
  const [page, setPage] = useState(5);
  const [short, setShort] = useState(3);
  return (
    <div className="grid w-full justify-items-start gap-6">
      <Pages page={page} pageCount={48} siblings={0} onPageChange={setPage} />
      <Pages page={short} pageCount={5} onPageChange={setShort} />
    </div>
  );
}

export function PaginationShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Results"
        description="The marker slides to the new page. paginationRange works out which pages to show, and keeps the same number of controls as you move, so nothing jumps around."
      >
        <ResultsDemo />
      </Demo>
      <Demo
        title="Long and short"
        description="With siblings={0}, only the current page shows between the ends of a long list. When every page fits, there are no ellipses. Previous and Next shrink to arrows on small screens."
      >
        <CompactDemo />
      </Demo>
    </div>
  );
}
