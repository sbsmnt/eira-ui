"use client";

import { SegmentedBar } from "@eira/ui/components/segmented-bar";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const sizesByProduct = {
  shirts: [
    { name: "S", value: 320 },
    { name: "M", value: 610 },
    { name: "L", value: 480 },
    { name: "XL", value: 150 },
  ],
  jeans: [
    { name: "S", value: 140 },
    { name: "M", value: 390 },
    { name: "L", value: 560 },
    { name: "XL", value: 330 },
  ],
};

function OrdersBySize() {
  const [product, setProduct] = useState<"shirts" | "jeans">("shirts");
  return (
    <div className="grid w-full max-w-xl gap-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium">Orders by size</p>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          aria-label="Product"
          value={product}
          onValueChange={(next: string) => next && setProduct(next as "shirts" | "jeans")}
        >
          <ToggleGroupItem value="shirts">Shirts</ToggleGroupItem>
          <ToggleGroupItem value="jeans">Jeans</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <SegmentedBar label={`Orders of ${product} by size`} data={sizesByProduct[product]} />
    </div>
  );
}

const products = [
  { name: "Linen shirt", sizes: [180, 420, 310, 90] },
  { name: "Slim jeans", sizes: [60, 240, 380, 210] },
  { name: "Wool jumper", sizes: [120, 260, 200, 140] },
];

export function SegmentedBarShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Orders by size"
        description="Shares of one whole, with a legend. Point at a segment or a legend entry to see its numbers; switch the product and the segments resize."
      >
        <OrdersBySize />
      </Demo>
      <Demo
        title="Values and shares"
        description='legend="both" shows each value with its share, here revenue by channel.'
      >
        <SegmentedBar
          className="w-full max-w-xl"
          label="Revenue by channel"
          legend="both"
          format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
          data={[
            { name: "Online store", value: 48200 },
            { name: "Marketplace", value: 21500 },
            { name: "Retail", value: 15800 },
            { name: "Wholesale", value: 9400 },
          ]}
        />
      </Demo>
      <Demo
        title="Slim, in a list"
        description='size="sm" with legend="none" fits a row of a table or card. Screen readers still get every share.'
      >
        <ul className="grid w-full max-w-xl gap-4">
          {products.map((product) => (
            <li
              key={product.name}
              className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-4"
            >
              <span className="truncate text-sm">{product.name}</span>
              <SegmentedBar
                size="sm"
                legend="none"
                label={`${product.name} orders by size`}
                data={["S", "M", "L", "XL"].map((name, index) => ({
                  name,
                  value: product.sizes[index] ?? 0,
                }))}
              />
            </li>
          ))}
        </ul>
      </Demo>
    </div>
  );
}
