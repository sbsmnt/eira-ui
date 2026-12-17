"use client";

import {
  type Filter,
  FilterBar,
  type FilterField,
  matchesFilters,
} from "@eira/ui/components/filter-bar";
import { NumberTicker } from "@eira/ui/components/number-ticker";
import { CircleDot, Euro, Shapes, Type } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const fields: FilterField[] = [
  {
    id: "status",
    label: "Status",
    icon: <CircleDot />,
    type: "select",
    options: [
      { value: "active", label: "Active" },
      { value: "draft", label: "Draft" },
      { value: "archived", label: "Archived" },
    ],
  },
  {
    id: "category",
    label: "Category",
    icon: <Shapes />,
    type: "select",
    options: [
      { value: "bags", label: "Bags" },
      { value: "shirts", label: "Shirts" },
      { value: "knitwear", label: "Knitwear" },
      { value: "home", label: "Home" },
    ],
  },
  { id: "price", label: "Price", icon: <Euro />, type: "number", unit: "€" },
  { id: "name", label: "Name", icon: <Type />, type: "text" },
];

const products = [
  { name: "Canvas tote", status: "active", category: "bags", price: 24 },
  { name: "Linen shirt", status: "active", category: "shirts", price: 68 },
  { name: "Wool socks", status: "active", category: "knitwear", price: 12 },
  { name: "Leather weekender", status: "draft", category: "bags", price: 240 },
  { name: "Merino jumper", status: "active", category: "knitwear", price: 95 },
  { name: "Oxford shirt", status: "archived", category: "shirts", price: 55 },
  { name: "Ceramic mug", status: "active", category: "home", price: 18 },
  { name: "Cotton throw", status: "draft", category: "home", price: 72 },
];

const statusTone: Record<string, string> = {
  active: "bg-emerald-500",
  draft: "bg-amber-500",
  archived: "bg-muted-foreground/50",
};

function Products({ initial = [] }: { initial?: Filter[] }) {
  const [filters, setFilters] = useState<Filter[]>(initial);
  const shown = products.filter((product) => matchesFilters(product, filters, fields));
  return (
    <div className="grid w-full max-w-2xl gap-4">
      <FilterBar fields={fields} value={filters} onValueChange={setFilters} locale="en-GB" />
      <div className="overflow-hidden rounded-lg border">
        <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
          <span>
            Showing <NumberTicker value={shown.length} className="font-medium text-foreground" /> of{" "}
            {products.length} products
          </span>
          <span>Price</span>
        </div>
        <ul className="divide-y">
          <AnimatePresence initial={false}>
            {shown.map((product) => (
              <motion.li
                key={product.name}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className={`size-2 rounded-full ${statusTone[product.status]}`} />
                  <span className="flex-1 font-medium">{product.name}</span>
                  <span className="text-muted-foreground capitalize">{product.category}</span>
                  <span className="w-16 text-right tabular-nums">€{product.price}</span>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {shown.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No products match these filters.
          </p>
        )}
      </div>
    </div>
  );
}

export function FilterBarShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Products"
        description="Press Filter, pick a field, then a value. Change a chip's operator or value in place, or remove it. Status and category take several choices at once; matchesFilters keeps the list in step."
      >
        <Products />
      </Demo>
      <Demo
        title="Starting filters"
        description="Pass filters to start from, such as a saved view: here active products over €20."
      >
        <Products
          initial={[
            { id: "status", field: "status", operator: "is", value: ["active"] },
            { id: "price", field: "price", operator: "gt", value: 20 },
          ]}
        />
      </Demo>
    </div>
  );
}
