"use client";

import { Button } from "@eira/ui/components/button";
import { CartButton, CartDrawer, type CartItem } from "@eira/ui/components/cart-drawer";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const picture = (colours: string) => <div className={`bg-linear-to-br ${colours}`} />;

const products: CartItem[] = [
  {
    id: "beans",
    name: "Morning beans",
    detail: "Whole, 250 g",
    price: 11.5,
    quantity: 2,
    image: picture("from-amber-200 via-orange-400 to-rose-500"),
  },
  {
    id: "mug",
    name: "Stone mug",
    detail: "Blue",
    price: 18,
    quantity: 1,
    image: picture("from-sky-300 via-indigo-500 to-slate-900"),
    max: 3,
  },
];

/** Stands in for your server. */
const wait = () => new Promise((done) => setTimeout(done, 1200));

function Shop() {
  const [items, setItems] = useState(products);
  const [open, setOpen] = useState(false);
  const add = (product: CartItem) => {
    const there = items.some(({ id }) => id === product.id);
    setItems(
      there
        ? items.map((item) =>
            item.id === product.id
              ? { ...item, quantity: Math.min(item.max ?? 99, item.quantity + 1) }
              : item,
          )
        : [...items, { ...product, quantity: 1 }],
    );
  };
  return (
    <div className="grid w-full max-w-md gap-4 rounded-xl border bg-background p-5">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Small Hours Coffee</p>
        <CartDrawer
          open={open}
          onOpenChange={setOpen}
          currency="EUR"
          items={items}
          onQuantityChange={(id, quantity) =>
            setItems(items.map((item) => (item.id === id ? { ...item, quantity } : item)))
          }
          onRemove={(id) => setItems(items.filter((item) => item.id !== id))}
          onRestore={(item, index) => setItems(items.toSpliced(index, 0, item))}
          onCheckout={wait}
          freeDeliveryFrom={50}
          lines={[{ label: "Delivery", amount: "Worked out next" }]}
          note="Prices include VAT."
        >
          <CartButton count={items.reduce((sum, { quantity }) => sum + quantity, 0)} />
        </CartDrawer>
      </div>
      {products.map((product) => (
        <div key={product.id} className="flex items-center gap-3 text-sm">
          <div className="size-12 overflow-hidden rounded-lg [&>*]:size-full">{product.image}</div>
          <div className="flex-1">
            <p className="font-medium">{product.name}</p>
            <p className="text-muted-foreground">{product.detail}</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => add(product)}>
            Add
          </Button>
        </div>
      ))}
    </div>
  );
}

function Discount() {
  const [items, setItems] = useState(products.slice(0, 1));
  return (
    <CartDrawer
      currency="EUR"
      items={items}
      onQuantityChange={(id, quantity) =>
        setItems(items.map((item) => (item.id === id ? { ...item, quantity } : item)))
      }
      onRemove={() => setItems([])}
      onCheckout={wait}
      lines={[
        { label: "Delivery", amount: 4.9 },
        { label: "Welcome gift", amount: -5 },
      ]}
    >
      <Button variant="outline">Open cart</Button>
    </CartDrawer>
  );
}

export function CartDrawerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A small shop"
        description="Add something and the count pops. In the cart, change how many, or remove one and undo it."
        className="flex justify-center"
      >
        <Shop />
      </Demo>
      <Demo
        title="Delivery and a discount"
        description="Extra lines are added up in the total. Any button can open the cart."
      >
        <Discount />
      </Demo>
    </div>
  );
}
