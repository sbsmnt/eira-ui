import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Combobox } from "@/components/ui/combobox";
import { DataTable } from "@/components/ui/data-table";
import { VirtualList, type VirtualListHandle } from "@/components/ui/virtual-list";

// jsdom lays nothing out, so give every element a size: rows 40 tall, anything else 400.
const isRow = (element: Element) => element.hasAttribute("data-index");
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return isRow(this) ? 40 : 400;
  });
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1_000_000);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
  Element.prototype.scrollTo = function (this: Element, options?: ScrollToOptions | number) {
    if (typeof options !== "object") return;
    this.scrollTop = options.top ?? 0;
    fireEvent.scroll(this);
  } as typeof Element.prototype.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

const items = Array.from({ length: 10_000 }, (_, i) => `Row ${i + 1}`);
const scrollTo = (element: Element, top: number) => {
  element.scrollTop = top;
  fireEvent.scroll(element);
};

describe("VirtualList", () => {
  it("draws only the rows in view, each with its place in the whole list", () => {
    render(
      <VirtualList label="Rows" items={items} estimateSize={40}>
        {(item) => item}
      </VirtualList>,
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows.length).toBeLessThan(40);
    expect(rows[0]).toHaveTextContent("Row 1");
    expect(rows[0]).toHaveAttribute("aria-posinset", "1");
    expect(rows[0]).toHaveAttribute("aria-setsize", "10000");
  });

  it("draws other rows when scrolled", () => {
    render(
      <VirtualList label="Rows" items={items} estimateSize={40}>
        {(item) => item}
      </VirtualList>,
    );
    scrollTo(screen.getByRole("region"), 40 * 5000);
    expect(screen.getByText("Row 5001")).toBeInTheDocument();
    expect(screen.queryByText("Row 1")).not.toBeInTheDocument();
  });

  it("scrolls to a row from code", async () => {
    const handle = React.createRef<VirtualListHandle>();
    render(
      <VirtualList label="Rows" items={items} estimateSize={40} handleRef={handle}>
        {(item) => item}
      </VirtualList>,
    );
    React.act(() => handle.current?.scrollToIndex(7000));
    expect(await screen.findByText("Row 7001")).toBeInTheDocument();
  });

  it("keeps the focused row when it's scrolled away", () => {
    render(
      <VirtualList label="Rows" items={items} estimateSize={40}>
        {(item) => <button type="button">{item}</button>}
      </VirtualList>,
    );
    const button = screen.getByRole("button", { name: "Row 2" });
    React.act(() => button.focus());
    scrollTo(screen.getByRole("region"), 40 * 5000);
    expect(button).toHaveFocus();
    React.act(() => button.blur());
    expect(screen.queryByRole("button", { name: "Row 2" })).not.toBeInTheDocument();
  });

  it("asks for more near the end, once for each length", async () => {
    const onEndReached = vi.fn();
    const list = (count: number) => (
      <VirtualList
        label="Rows"
        items={items.slice(0, count)}
        estimateSize={40}
        onEndReached={onEndReached}
      >
        {(item) => item}
      </VirtualList>
    );
    const { rerender } = render(list(100));
    expect(onEndReached).not.toHaveBeenCalled();
    const region = screen.getByRole("region");
    scrollTo(region, 40 * 85);
    await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1));
    scrollTo(region, 40 * 90);
    expect(onEndReached).toHaveBeenCalledTimes(1);
    rerender(list(200));
    expect(onEndReached).toHaveBeenCalledTimes(1);
    scrollTo(region, 40 * 190);
    await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(2));
  });

  it("says when it's empty", () => {
    render(
      <VirtualList label="Rows" items={[]} empty="No rows">
        {(item) => item}
      </VirtualList>,
    );
    expect(screen.getByText("No rows")).toBeInTheDocument();
  });
});

describe("long lists elsewhere", () => {
  const options = items.map((label, i) => ({ value: `v${i}`, label }));

  it("Combobox draws part of a long list, and End reaches the last option", async () => {
    const onValueChange = vi.fn();
    render(<Combobox aria-label="Row" options={options} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("combobox"));
    expect((await screen.findAllByRole("option")).length).toBeLessThan(60);
    await userEvent.keyboard("{End}");
    const last = await screen.findByRole("option", { name: "Row 10000" });
    expect(last).toHaveAttribute("aria-setsize", "10000");
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-activedescendant", last.id);
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("v9999");
  });

  it("Combobox draws every option of a short list", async () => {
    render(<Combobox aria-label="Row" options={options.slice(0, 100)} />);
    await userEvent.click(screen.getByRole("combobox"));
    expect(await screen.findAllByRole("option")).toHaveLength(100);
  });

  it("DataTable scrolls every row with maxHeight, and still selects and sorts them all", async () => {
    render(
      <DataTable
        data={items.map((name, id) => ({ id, name }))}
        columns={[
          { id: "id", header: "Number", sortable: true },
          { id: "name", header: "Name" },
        ]}
        getRowId={(row) => row.id}
        label="Rows"
        maxHeight={400}
        selectable
      />,
    );
    const table = screen.getByRole("table");
    expect(table).toHaveAttribute("aria-rowcount", "10001");
    expect(within(table).getAllByRole("row").length).toBeLessThan(60);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

    const box = table.parentElement as HTMLElement;
    scrollTo(box, 40 * 5000);
    expect(screen.queryByText("Row 1")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Number/ }));
    await userEvent.click(screen.getByRole("button", { name: /Number/ }));
    expect(box.scrollTop).toBe(0);
    fireEvent.scroll(box);
    expect(await screen.findByText("Row 10000")).toBeInTheDocument();

    await userEvent.click(within(table).getAllByRole("checkbox")[0] as HTMLElement);
    expect(screen.getByText(/10000 of 10000/)).toBeInTheDocument();
  });
});
