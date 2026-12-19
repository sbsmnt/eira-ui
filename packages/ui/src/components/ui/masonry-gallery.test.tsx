import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  arrangeColumns,
  arrangeRows,
  type GalleryPhoto,
  MasonryGallery,
} from "@/components/ui/masonry-gallery";

const wide = { width: 200, height: 100 };
const tall = { width: 100, height: 200 };
const square = { width: 100, height: 100 };

describe("arrangeColumns", () => {
  const options = { columnWidth: 100, minColumns: 1, gap: 10 };

  it("puts each photo in the shortest column, in its own shape", () => {
    const { places, height } = arrangeColumns([tall, square, wide], 210, options);
    expect(places).toEqual([
      { x: 0, y: 0, width: 100, height: 200 },
      { x: 110, y: 0, width: 100, height: 100 },
      { x: 110, y: 110, width: 100, height: 50 },
    ]);
    expect(height).toBe(200);
  });

  it("keeps to the fewest columns, and copes with none or a missing size", () => {
    const narrow = arrangeColumns([square], 110, { ...options, minColumns: 2 });
    expect(narrow.places[0]?.width).toBe(50);
    expect(arrangeColumns([], 210, options)).toEqual({ places: [], height: 0 });
    expect(arrangeColumns([{ width: 0, height: 0 }], 100, options).height).toBe(100);
  });
});

describe("arrangeRows", () => {
  it("fills every row to the edge but the last", () => {
    const { places } = arrangeRows([wide, square, tall, wide, square], 400, {
      rowHeight: 120,
      gap: 10,
    });
    const rows = Map.groupBy(places, ({ y }) => y);
    const ends = [...rows.values()].map((row) => Math.max(...row.map((p) => p.x + p.width)));
    expect(rows.size).toBeGreaterThan(1);
    for (const end of ends.slice(0, -1)) expect(end).toBeCloseTo(400);
    expect(ends[ends.length - 1]).toBeLessThanOrEqual(400.001);
    for (const row of rows.values()) expect(new Set(row.map((p) => p.height)).size).toBe(1);
  });

  it("doesn't blow up a last photo on its own", () => {
    const { places } = arrangeRows([square], 1000, { rowHeight: 150, gap: 10 });
    expect(places[0]).toEqual({ x: 0, y: 0, width: 150, height: 150 });
  });
});

describe("MasonryGallery", () => {
  const photos: GalleryPhoto[] = [
    { src: "/a.jpg", alt: "Dunes", ...wide, caption: "Late afternoon" },
    { src: "/b.jpg", alt: "Album", ...tall, href: "#album" },
    { src: "/c.jpg", alt: "Pines", ...square },
  ];

  it("opens a photo in the viewer and gives the focus back", async () => {
    render(<MasonryGallery label="Summer" photos={photos} />);
    expect(screen.getByRole("list", { name: "Summer" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Pines/ }));
    const viewer = await screen.findByRole("dialog", { name: "Summer" });
    // The link isn't part of it.
    expect(viewer).toHaveTextContent("Photo 2 of 2");
    expect(within(viewer).getByRole("img", { name: "Pines" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole("button", { name: /Pines/ })).toHaveFocus());
  });

  it("makes a photo with an href a link", () => {
    render(<MasonryGallery label="Summer" photos={photos} />);
    expect(screen.getByRole("link", { name: "Album" })).toHaveAttribute("href", "#album");
  });
});
