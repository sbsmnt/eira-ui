import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BarList } from "./bar-list";
import { Funnel } from "./funnel";
import { Heatmap } from "./heatmap";
import { SegmentedBar } from "./segmented-bar";
import { squarify, Treemap } from "./treemap";

const products = [
  { name: "Canvas tote", value: 860 },
  { name: "Linen shirt", value: 1240 },
  { name: "Wool socks", value: 410 },
];

describe("BarList", () => {
  it("ranks items largest first and shows each value", () => {
    render(<BarList data={products} />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining("Linen shirt"),
      expect.stringContaining("Canvas tote"),
      expect.stringContaining("Wool socks"),
    ]);
    expect(items[0]).toHaveTextContent("1,240");
  });

  it("keeps the given order with sort none, and shows shares", () => {
    render(<BarList data={products} sort="none" showShare />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Canvas tote");
    // 860 of 2,510.
    expect(items[0]).toHaveTextContent("34.3%");
  });

  it("makes rows buttons with onSelect", async () => {
    const onSelect = vi.fn();
    render(<BarList data={products} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole("button", { name: /Wool socks/ }));
    expect(onSelect).toHaveBeenCalledWith(products[2]);
  });
});

describe("SegmentedBar", () => {
  const sizes = [
    { name: "S", value: 300 },
    { name: "M", value: 500 },
    { name: "L", value: 200 },
  ];

  it("lists every share in a labelled legend", () => {
    render(<SegmentedBar label="Orders by size" data={sizes} />);
    const legend = screen.getByRole("list", { name: "Orders by size" });
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["S30%", "M50%", "L20%"]);
  });

  it("shows values in the legend when asked, and keeps a hidden list without one", () => {
    const { rerender } = render(<SegmentedBar label="Orders" data={sizes} legend="both" />);
    expect(screen.getByText("500 (50%)")).toBeInTheDocument();
    rerender(<SegmentedBar label="Orders" data={sizes} legend="none" />);
    expect(screen.getByRole("list", { name: "Orders" })).toHaveClass("sr-only");
    expect(screen.getByText("M: 500, 50%")).toBeInTheDocument();
  });

  it("shows a segment's value and share on hover", async () => {
    const { container } = render(<SegmentedBar label="Orders" data={sizes} legend="none" />);
    const segments = container.querySelectorAll("[data-slot=segmented-bar-segment]");
    expect(segments).toHaveLength(3);
    fireEvent.pointerEnter(segments[1] as Element);
    expect(await screen.findByText("500 · 50%")).toBeInTheDocument();
  });
});

describe("Funnel", () => {
  const stages = [
    { name: "Sent", value: 10000 },
    { name: "Opened", value: 4000 },
    { name: "Clicked", value: 1000 },
  ];

  it("gives screen readers each stage against the first and the one before", () => {
    render(<Funnel label="Campaign" data={stages} />);
    const list = screen.getByRole("list", { name: "Campaign" });
    const items = within(list).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Sent: 10,000, 100% of Sent");
    expect(items[2]).toHaveTextContent("Clicked: 1,000, 10% of Sent, 25% of Opened");
  });

  it("shows conversion and drop-off between stages, unless hidden", () => {
    const { container, rerender } = render(<Funnel label="Campaign" data={stages} />);
    const steps = container.querySelectorAll("[data-slot=funnel-step]");
    expect(steps).toHaveLength(2);
    expect(steps[0]).toHaveTextContent("↓ 40%");
    expect(steps[0]).toHaveTextContent("−6,000");
    rerender(<Funnel label="Campaign" data={stages} hideConversion />);
    expect(container.querySelector("[data-slot=funnel-step]")).not.toHaveTextContent("40%");
  });
});

describe("Heatmap", () => {
  const props = {
    label: "Open rate",
    rows: ["Mon", "Tue"],
    columns: ["9:00", "12:00", "18:00"],
    values: [
      [0.1, 0.3, null],
      [0.2, 0.5, 0.4],
    ],
    format: { style: "percent" } as const,
  };

  it("is a captioned table with row and column headers", () => {
    render(<Heatmap {...props} />);
    const table = screen.getByRole("table", { name: "Open rate" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Row", "9:00", "12:00", "18:00"]);
    expect(within(table).getByRole("rowheader", { name: "Tue" })).toBeInTheDocument();
    expect(within(table).getByText("50%")).toBeInTheDocument();
    expect(within(table).getByText("No data")).toBeInTheDocument();
  });

  it("labels every nth column but keeps the rest for screen readers", () => {
    render(<Heatmap {...props} columnLabelEvery={2} />);
    expect(screen.getByText("12:00")).toHaveClass("sr-only");
    expect(screen.getByText("18:00")).not.toHaveClass("sr-only");
  });

  it("shows a cell's row, column and value on hover", async () => {
    const { container } = render(<Heatmap {...props} />);
    const cells = container.querySelectorAll("[data-slot=heatmap-cell]");
    fireEvent.pointerEnter(cells[4] as Element);
    const tooltip = await screen.findByText("Tue · 12:00");
    expect(tooltip.parentElement).toHaveTextContent("Tue · 12:0050%");
  });
});

describe("squarify", () => {
  it("fills the box exactly, largest first", () => {
    const rects = squarify([6, 6, 4, 3, 2, 2, 1], { x: 0, y: 0, width: 6, height: 4 });
    const area = rects.reduce((sum, rect) => sum + rect.width * rect.height, 0);
    expect(area).toBeCloseTo(24);
    expect(rects[0]?.width && rects[0].width * rects[0].height).toBeCloseTo(6);
    for (const rect of rects) {
      expect(rect.x + rect.width).toBeLessThanOrEqual(6 + 1e-9);
      expect(rect.y + rect.height).toBeLessThanOrEqual(4 + 1e-9);
    }
  });

  it("keeps tiles close to square", () => {
    const rects = squarify([1, 1, 1, 1], { x: 0, y: 0, width: 100, height: 100 });
    for (const rect of rects) expect(rect.width / rect.height).toBeCloseTo(1);
  });
});

describe("Treemap", () => {
  const data = [
    {
      name: "Tops",
      children: [
        { name: "Shirts", value: 40 },
        { name: "Knitwear", value: 20 },
      ],
    },
    { name: "Accessories", value: 40 },
  ];

  it("describes each tile, and zooms into a category and back", async () => {
    render(<Treemap label="Revenue" data={data} />);
    const tops = screen.getByRole("button", { name: "Tops: 60, 60%. Show 2 inside" });
    expect(screen.getByRole("img", { name: "Accessories: 40, 40%" })).toBeInTheDocument();

    await userEvent.click(tops);
    await waitFor(() =>
      expect(screen.getByRole("img", { name: "Shirts: 40, 66.7%" })).toBeInTheDocument(),
    );
    expect(screen.getByRole("img", { name: "Shirts: 40, 66.7%" })).toHaveFocus();
    expect(screen.getByRole("navigation")).toHaveTextContent("Revenue/Tops");
    expect(screen.getByText("Tops", { selector: "[aria-current]" })).toHaveAttribute(
      "aria-current",
      "location",
    );

    await userEvent.click(screen.getByRole("button", { name: "Revenue" }));
    await waitFor(() =>
      expect(screen.queryByRole("img", { name: /Shirts/ })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: /Tops/ })).toHaveFocus();
  });
});
