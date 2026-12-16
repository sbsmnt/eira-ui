"use client";

import { Badge } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import { DataTable, type DataTableColumn } from "@eira/ui/components/data-table";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { useCallback, useState } from "react";
import { Demo } from "~/app/_components/demo";

type Status = "paid" | "pending" | "overdue";
type Invoice = {
  id: string;
  customer: string;
  email: string;
  status: Status;
  amount: number;
  due: string;
};

const customers = [
  ["Alex Rivera", "alex@northwind.test"],
  ["Sam Okafor", "sam@lumen.test"],
  ["Jordan Lee", "jordan@harbor.test"],
  ["Casey Moreau", "casey@fieldnote.test"],
  ["Riley Chen", "riley@quartz.test"],
  ["Morgan Silva", "morgan@pinecone.test"],
  ["Taylor Brooks", "taylor@orbit.test"],
  ["Jamie Novak", "jamie@kestrel.test"],
] as const;

const statuses: Status[] = ["paid", "pending", "overdue", "paid", "pending", "paid"];

const initial: Invoice[] = Array.from({ length: 23 }, (_, i) => {
  const [customer, email] = customers[(i * 5) % customers.length] ?? customers[0];
  const day = ((i * 7) % 28) + 1;
  return {
    id: `INV-${String(1042 + i)}`,
    customer,
    email,
    status: statuses[(i * 7) % statuses.length] ?? "paid",
    amount: Math.round(((i * 7919) % 4800) + 120) * 1.25,
    due: `2026-${String((i % 3) + 10).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
  };
});

const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" });
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

const statusBadge: Record<Status, React.ReactNode> = {
  paid: (
    <Badge variant="soft" dot>
      Paid
    </Badge>
  ),
  pending: (
    <Badge variant="outline" dot>
      Pending
    </Badge>
  ),
  overdue: (
    <Badge variant="destructive" dot="pulse">
      Overdue
    </Badge>
  ),
};

const columns: DataTableColumn<Invoice>[] = [
  {
    id: "id",
    header: "Invoice",
    sortable: true,
    hideable: false,
    cell: (row) => <span className="font-mono text-xs">{row.id}</span>,
  },
  {
    id: "customer",
    header: "Customer",
    sortable: true,
    cell: (row) => (
      <div className="grid leading-tight">
        <span className="font-medium">{row.customer}</span>
        <span className="text-xs text-muted-foreground">{row.email}</span>
      </div>
    ),
    value: (row) => `${row.customer} ${row.email}`,
  },
  { id: "status", header: "Status", sortable: true, cell: (row) => statusBadge[row.status] },
  {
    id: "due",
    header: "Due",
    sortable: true,
    searchable: false,
    cell: (row) => date.format(new Date(row.due)),
  },
  {
    id: "amount",
    header: "Amount",
    align: "right",
    sortable: true,
    searchable: false,
    cell: (row) => money.format(row.amount),
  },
];

type Filter = "all" | Status;

export function DataTableShowcase() {
  const [invoices, setInvoices] = useState(initial);
  const [status, setStatus] = useState<Filter>("all");
  // A stable function, so the table only goes back to page 1 when the filter really changes.
  const filter = useCallback((row: Invoice) => status === "all" || row.status === status, [status]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Demo
        title="Invoices"
        description="Search, sort by any column, filter by status, hide columns and page through. Tick rows to raise the action bar: mark them paid, or delete them and watch the rest close the gap."
        className="block"
      >
        <DataTable
          data={invoices}
          columns={columns}
          getRowId={(row) => row.id}
          label="Invoices"
          noun={["invoice", "invoices"]}
          searchPlaceholder="Search invoices…"
          pageSize={6}
          selectable
          filter={filter}
          toolbar={
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={status}
              onValueChange={(next: string) => next && setStatus(next as Filter)}
              aria-label="Status"
            >
              <ToggleGroupItem value="all">All</ToggleGroupItem>
              <ToggleGroupItem value="paid">Paid</ToggleGroupItem>
              <ToggleGroupItem value="pending">Pending</ToggleGroupItem>
              <ToggleGroupItem value="overdue">Overdue</ToggleGroupItem>
            </ToggleGroup>
          }
          selectionActions={(rows, clear) => (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const ids = new Set(rows.map((row) => row.id));
                  setInvoices((current) =>
                    current.map((row) => (ids.has(row.id) ? { ...row, status: "paid" } : row)),
                  );
                  clear();
                }}
              >
                Mark paid
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  const ids = new Set(rows.map((row) => row.id));
                  setInvoices((current) => current.filter((row) => !ids.has(row.id)));
                  clear();
                }}
              >
                Delete
              </Button>
            </>
          )}
        />
        {invoices.length < initial.length && (
          <Button variant="ghost" size="sm" className="mt-2" onClick={() => setInvoices(initial)}>
            Restore deleted invoices
          </Button>
        )}
      </Demo>
    </div>
  );
}
