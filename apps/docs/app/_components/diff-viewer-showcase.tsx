"use client";

import { DiffViewer } from "@eira/ui/components/diff-viewer";
import { Textarea } from "@eira/ui/components/textarea";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const before = `import { getPrice } from "./prices";

type Item = { id: string; quantity: number };

/** The cost of everything in the cart. */
export function cartTotal(items: Item[]) {
  let total = 0;
  for (const item of items) {
    total += getPrice(item.id) * item.quantity;
  }
  return total;
}

export function itemCount(items: Item[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function isEmpty(items: Item[]) {
  return items.length === 0;
}

export function removeItem(items: Item[], id: string) {
  return items.filter((item) => item.id !== id);
}

export function formatTotal(total: number) {
  return "$" + total.toFixed(2);
}
`;

const after = `import { getPrice } from "./prices";

type Item = { id: string; quantity: number };

/** The cost of everything in the cart, after any discount. */
export function cartTotal(items: Item[], discount = 0) {
  let total = 0;
  for (const item of items) {
    total += getPrice(item.id) * item.quantity;
  }
  return total * (1 - discount);
}

export function itemCount(items: Item[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function isEmpty(items: Item[]) {
  return items.length === 0;
}

export function removeItem(items: Item[], id: string) {
  return items.filter((item) => item.id !== id);
}

const money = new Intl.NumberFormat("en", { style: "currency", currency: "USD" });

export function formatTotal(total: number) {
  return money.format(total);
}
`;

const draft = `We are opening a new shop in the old town.
Join us on Friday from 6 pm.
There will be music and snacks.`;

function Compare() {
  const [text, setText] = useState(
    draft.replace("Friday from 6 pm", "Saturday from 5 pm").replace("snacks", "cake"),
  );
  return (
    <div className="grid w-full gap-4">
      <Textarea
        aria-label="New version"
        rows={3}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <DiffViewer title="Invitation" oldCode={draft} newCode={text} />
    </div>
  );
}

export function DiffViewerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A change to a file"
        description="The words that changed stand out. Unchanged lines are folded away until you open them."
        className="block"
      >
        <DiffViewer title="cart.ts" lang="ts" oldCode={before} newCode={after} />
      </Demo>
      <Demo
        title="Side by side"
        description="Each removed line sits next to what replaced it, and selecting one side to copy it leaves the other alone. In a narrow space it goes back to one column."
        className="block"
      >
        <DiffViewer
          title="cart.ts"
          lang="ts"
          oldCode={before}
          newCode={after}
          defaultView="split"
        />
      </Demo>
      <Demo
        title="As you type"
        description="It works for any text, not only code. Edit the invitation to see it keep up."
        className="block"
      >
        <Compare />
      </Demo>
    </div>
  );
}
