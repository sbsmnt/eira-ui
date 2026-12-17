"use client";

import { Treemap } from "@eira/ui/components/treemap";
import { Demo } from "~/app/_components/demo";

const revenue = [
  {
    name: "Tops",
    children: [
      { name: "Shirts", value: 42100 },
      { name: "T-shirts", value: 26800 },
      { name: "Knitwear", value: 18300 },
      { name: "Hoodies", value: 9700 },
    ],
  },
  {
    name: "Bottoms",
    children: [
      { name: "Jeans", value: 31200 },
      { name: "Chinos", value: 14600 },
      { name: "Shorts", value: 8900 },
    ],
  },
  {
    name: "Outerwear",
    children: [
      { name: "Jackets", value: 22400 },
      { name: "Coats", value: 17100 },
    ],
  },
  {
    name: "Accessories",
    children: [
      { name: "Bags", value: 9800 },
      { name: "Belts", value: 4200 },
      { name: "Socks", value: 3600 },
      { name: "Hats", value: 2100 },
    ],
  },
  {
    name: "Shoes",
    children: [
      { name: "Sneakers", value: 15300 },
      { name: "Boots", value: 11800 },
    ],
  },
];

export function TreemapShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Revenue by category"
        description="Each category is a tile sized by its revenue. Choose one to zoom in on its products; the trail above zooms back out."
        className="block"
      >
        <Treemap
          label="Revenue by category"
          data={revenue}
          format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
          className="h-96"
        />
      </Demo>
      <Demo
        title="One level"
        description="Without children, each tile is a leaf: here subscribers by where they signed up."
        className="block"
      >
        <Treemap
          label="Subscribers by sign-up source"
          className="h-64 max-w-2xl"
          data={[
            { name: "Checkout", value: 8200 },
            { name: "Pop-up", value: 5400 },
            { name: "Footer form", value: 2900 },
            { name: "Giveaway", value: 1800 },
            { name: "In store", value: 1200 },
            { name: "Referral", value: 640 },
          ]}
        />
      </Demo>
    </div>
  );
}
