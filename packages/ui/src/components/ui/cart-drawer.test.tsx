import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { CartButton, CartDrawer, type CartDrawerProps } from "@/components/ui/cart-drawer";

const start = [
  { id: "beans", name: "Beans", price: 0.1, quantity: 2 },
  { id: "mug", name: "Mug", price: 0.2, quantity: 1, max: 2 },
];

function Shop(props: Partial<CartDrawerProps>) {
  const [items, setItems] = React.useState(start);
  return (
    <CartDrawer
      defaultOpen
      currency="EUR"
      items={items}
      onQuantityChange={(id, quantity) =>
        setItems(items.map((item) => (item.id === id ? { ...item, quantity } : item)))
      }
      onRemove={(id) => setItems(items.filter((item) => item.id !== id))}
      onRestore={(item, index) => setItems(items.toSpliced(index, 0, item as never))}
      {...props}
    />
  );
}

const total = () => screen.getByText("Total").nextElementSibling;
const row = (name: string) =>
  screen.getByText(name).closest("[data-slot=cart-item]") as HTMLElement;
const button = (name: string, item?: string) =>
  within(item ? row(item) : document.body).getByRole("button", { name });

describe("CartDrawer", () => {
  it("adds up to the cent, with the extra lines", () => {
    render(
      <Shop
        lines={[
          { label: "Delivery", amount: 4.9 },
          { label: "Gift", amount: -1 },
          { label: "Tax", amount: "Worked out next" },
        ]}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Your cart" })).toHaveTextContent("3 items");
    expect(total()).toHaveTextContent("€4.30");
    expect(screen.getByText("-€1.00")).toBeInTheDocument();
    expect(screen.getByText("Worked out next")).toBeInTheDocument();
  });

  it("changes how many, up to the most there is", async () => {
    const onQuantityChange = vi.fn();
    render(<Shop onQuantityChange={onQuantityChange} />);
    await userEvent.click(button("One less", "Beans"));
    await userEvent.click(button("One more", "Mug"));
    expect(onQuantityChange.mock.calls).toEqual([
      ["beans", 1],
      ["mug", 2],
    ]);
  });

  it("stops at the most there is", async () => {
    render(<Shop />);
    await userEvent.click(button("One more", "Mug"));
    expect(button("One more", "Mug")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button("One more", "Mug"));
    expect(total()).toHaveTextContent("€0.60");
  });

  it("removes the last one, keeps the focus, and can undo it", async () => {
    render(<Shop />);
    act(() => button("Remove Mug").focus());
    await userEvent.keyboard("{Enter}");
    expect(button("One less", "Beans")).toHaveFocus();
    await waitFor(() => expect(screen.queryByText("Mug")).toBeNull());
    expect(screen.getByText("Removed Mug").closest("[role=status]")).not.toBeNull();
    await userEvent.click(button("Undo"));
    expect(screen.getByText("Mug")).toBeInTheDocument();
    expect(total()).toHaveTextContent("€0.40");
  });

  it("says when it's empty", () => {
    render(<Shop items={[]} empty="Nothing yet" onCheckout={() => {}} />);
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check out" })).toBeNull();
  });

  it("says how far free delivery is", async () => {
    render(<Shop freeDeliveryFrom={0.6} />);
    expect(screen.getByText(/away from free delivery/)).toHaveTextContent(
      "€0.20 away from free delivery",
    );
    await userEvent.click(button("One more", "Mug"));
    expect(screen.getByText("You get free delivery")).toBeInTheDocument();
  });

  it("says when checking out fails", async () => {
    render(<Shop onCheckout={() => Promise.reject(new Error("offline"))} />);
    await userEvent.click(screen.getByRole("button", { name: "Check out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Checking out didn't work.");
  });

  it("opens from its button and closes again", async () => {
    render(
      <Shop defaultOpen={false}>
        <CartButton count={1} />
      </Shop>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Cart, 1 item" }));
    await userEvent.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
