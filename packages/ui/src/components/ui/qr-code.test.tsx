import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeQR, QRCode, saveQRCode } from "@/components/ui/qr-code";

const draw = (value: string, level?: "L" | "M" | "Q" | "H") =>
  encodeQR(value, level)
    ?.map((row) => row.map((on) => (on ? "#" : ".")).join(""))
    .join("\n");

describe("encodeQR", () => {
  it("makes a code that has been read back by a real scanner", () => {
    expect(draw("eira")).toMatchInlineSnapshot(`
      "#######.###.#.#######
      #.....#...###.#.....#
      #.###.#.#..#..#.###.#
      #.###.#.....#.#.###.#
      #.###.#.##.#..#.###.#
      #.....#...#.#.#.....#
      #######.#.#.#.#######
      ........#.#..........
      .....##..#....#.#.#.#
      .#.###.###..#.#.#....
      ..#..###.....#..####.
      #..#.#..#..##...####.
      ...####.............#
      ........##.#.#.#..#.#
      #######..###.###...#.
      #.....#.#.#..#.####.#
      #.###.#..####.##...#.
      #.###.#...#.##....#..
      #.###.#..###..#...###
      #.....#..###.#..#.#..
      #######...#.##..#.##."
    `);
  });

  it("has the three corner squares", () => {
    const grid = encodeQR("https://eira.example") ?? [];
    const last = grid.length - 1;
    for (const [row, column] of [
      [0, 0],
      [0, last - 6],
      [last - 6, 0],
    ] as const) {
      expect(grid[row]?.slice(column, column + 7)).toEqual(new Array(7).fill(true));
      expect(grid[row + 3]?.slice(column, column + 7)).toEqual([
        true,
        false,
        true,
        true,
        true,
        false,
        true,
      ]);
    }
  });

  it("grows with the text, up to 2,953 bytes", () => {
    expect(encodeQR("a")).toHaveLength(21);
    expect(encodeQR("a".repeat(2953), "L")).toHaveLength(177);
    expect(encodeQR("a".repeat(2954), "L")).toBeNull();
    // Two bytes each.
    expect(encodeQR("á".repeat(1477), "L")).toBeNull();
  });

  it("needs more room for a higher level", () => {
    const text = "a".repeat(200);
    expect(encodeQR(text, "H")?.length).toBeGreaterThan(encodeQR(text, "L")?.length ?? 0);
  });
});

describe("QRCode", () => {
  it("says what it's for", () => {
    const { rerender } = render(<QRCode value="https://eira.example" />);
    expect(screen.getByRole("img", { name: "QR code for https://eira.example" })).toBeVisible();
    rerender(<QRCode value="WIFI:S:Guests;;" label="Join the Wi-Fi" />);
    expect(screen.getByRole("img", { name: "Join the Wi-Fi" })).toBeVisible();
  });

  it("says so when the text is too long", () => {
    render(<QRCode value={"a".repeat(3000)} />);
    expect(screen.getByRole("alert")).toHaveTextContent("This is too long for a QR code.");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("draws the logo on top", () => {
    render(<QRCode value="eira" logo={<b>logo</b>} />);
    expect(screen.getByText("logo")).toBeInTheDocument();
  });
});

describe("saveQRCode", () => {
  afterEach(() => vi.restoreAllMocks());

  it("saves an SVG under the name given", async () => {
    let saved: Blob | undefined;
    URL.createObjectURL = (blob) => {
      saved = blob as Blob;
      return "blob:code";
    };
    URL.revokeObjectURL = () => {};
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    render(<QRCode value="eira" className="size-10" />);
    const svg = screen.getByRole("img") as unknown as SVGSVGElement;
    await saveQRCode(svg, { filename: "menu", format: "svg", size: 500 });
    expect(names).toEqual(["menu.svg"]);
    expect(saved?.type).toBe("image/svg+xml");
    expect(await saved?.text()).toContain('width="500"');
  });
});
