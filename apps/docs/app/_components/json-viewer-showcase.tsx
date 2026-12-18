"use client";

import { JsonViewer } from "@eira/ui/components/json-viewer";
import { Demo } from "~/app/_components/demo";

const order = {
  id: "order_1042",
  status: "shipped",
  paid: true,
  total: 84.5,
  discount: null,
  customer: { name: "Alex Morgan", "loyalty tier": "gold", tags: [] },
  items: [
    { sku: "mug-blue", name: "Blue mug", quantity: 2, price: 14.5 },
    { sku: "tea-oolong", name: "Oolong tea", quantity: 1, price: 55.5 },
  ],
  shipping: {
    method: "standard",
    address: { line1: "12 Maple Street", city: "Northfield", country: "GB" },
    events: [
      { at: "2026-06-02T09:14:00Z", status: "packed" },
      { at: "2026-06-03T16:40:00Z", status: "collected" },
    ],
  },
  note: "Please leave the parcel with the neighbour at number 14 if nobody answers. The bell sometimes doesn't work, so knock as well, and mind the step by the gate because it's loose on the left-hand side.",
};

// 5,000 readings, about 30,000 lines when they're all open.
const readings = {
  station: "north-roof",
  readings: Array.from({ length: 5000 }, (_, i) => ({
    id: i + 1,
    sensor: `S-${String(((i * 37) % 240) + 1).padStart(3, "0")}`,
    celsius: Math.round(120 + ((i * 7919) % 160)) / 10,
    ok: i % 97 !== 0,
  })),
};

export function JsonViewerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="An API response"
        description="Fold and open with a click or the arrow keys. Point at a row to copy its value or its path. Search for “status” and press Enter to step through the matches."
      >
        <JsonViewer label="Order" data={order} className="max-w-xl" />
      </Demo>
      <Demo
        title="Large data"
        description="5,000 readings. Press “Open all”: it becomes about 30,000 lines, and only those in view are drawn."
      >
        <JsonViewer label="Readings" data={readings} maxHeight={320} className="max-w-xl" />
      </Demo>
      <Demo
        title="On its own"
        description="Without the toolbar, for a small piece of data inside something else."
      >
        <JsonViewer
          label="Event"
          data={{ type: "user.created", data: { id: 7, email: "alex@example.com" } }}
          toolbar={false}
          className="max-w-sm"
        />
      </Demo>
    </div>
  );
}
