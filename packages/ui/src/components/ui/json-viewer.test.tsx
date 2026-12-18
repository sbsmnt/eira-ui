import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { JsonViewer } from "@/components/ui/json-viewer";

const data = {
  id: 7,
  name: "Blue mug",
  "in stock": true,
  tags: [],
  maker: { city: { name: "Porto" } },
};

const row = (name: RegExp | string) => screen.getByRole("treeitem", { name });
const active = () => {
  const id = screen.getByRole("tree").getAttribute("aria-activedescendant") as string;
  return document.getElementById(id);
};

describe("JsonViewer", () => {
  it("shows values and opens down to the default depth", () => {
    render(<JsonViewer label="Data" data={data} />);
    expect(row(/^name: "Blue mug"/)).toHaveAttribute("aria-level", "2");
    expect(row(/^maker/)).toHaveAttribute("aria-expanded", "true");
    expect(row(/^city/)).toHaveAttribute("aria-expanded", "false");
    expect(row(/^city/)).toHaveTextContent("1 key");
    expect(row(/^tags/)).not.toHaveAttribute("aria-expanded");
    expect(screen.queryByText(/Porto/)).not.toBeInTheDocument();
  });

  it("folds with a click and with the arrow keys", async () => {
    render(<JsonViewer label="Data" data={data} />);
    await userEvent.click(row(/^city/));
    expect(row(/^name: "Porto"/)).toBeInTheDocument();
    screen.getByRole("tree").focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(row(/^city/)).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{ArrowLeft}");
    expect(active()).toBe(row(/^maker/));
    await userEvent.keyboard("{Home}{ArrowDown}");
    expect(active()).toBe(row(/^id/));
    await userEvent.keyboard("{End}");
    expect(active()).toBe(row(/^city/));
  });

  it("searches inside folded parts and steps through matches", async () => {
    render(<JsonViewer label="Data" data={data} defaultDepth={1} />);
    const search = screen.getByRole("textbox", { name: "Search Data" });
    await userEvent.type(search, "name");
    await waitFor(() => expect(screen.getByText("1 of 2")).toBeInTheDocument());
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("2 of 2")).toBeInTheDocument();
    expect(row(/^name: "Porto"/)).toHaveAttribute("data-current");
    await userEvent.clear(search);
    await userEvent.type(search, "zzz");
    await waitFor(() => expect(screen.getByText("No matches")).toBeInTheDocument());
  });

  it("copies values and paths", async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, "writeText");
    render(
      <JsonViewer label="Data" data={{ list: [{ "first name": "Alex" }] }} defaultDepth={9} />,
    );
    await user.click(row(/^first name/));
    await user.click(screen.getAllByRole("button", { name: "Copy path" }).at(-1) as HTMLElement);
    expect(write).toHaveBeenLastCalledWith('list[0]["first name"]');
    screen.getByRole("tree").focus();
    await user.keyboard("{Control>}c{/Control}");
    expect(write).toHaveBeenLastCalledWith("Alex");
    await user.click(screen.getByRole("button", { name: "Copy all" }));
    expect(write).toHaveBeenLastCalledWith(
      JSON.stringify({ list: [{ "first name": "Alex" }] }, null, 2),
    );
  });

  it("opens and folds everything", async () => {
    render(<JsonViewer label="Data" data={data} />);
    await userEvent.click(screen.getByRole("button", { name: "Open all" }));
    expect(row(/^name: "Porto"/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Fold all" }));
    expect(row(/^maker/)).toHaveAttribute("aria-expanded", "false");
  });

  it("cuts long text until asked for the rest", async () => {
    render(<JsonViewer label="Data" data={{ note: "x".repeat(50) }} maxStringLength={10} />);
    expect(row(/^note/)).not.toHaveTextContent("x".repeat(50));
    await userEvent.click(screen.getByRole("button", { name: "Show all" }));
    expect(row(/^note/)).toHaveTextContent("x".repeat(50));
  });

  it("shows what JSON can't hold, and objects that contain themselves", async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, "writeText");
    const loop: Record<string, unknown> = {
      when: new Date(Date.UTC(2026, 0, 2)),
      nothing: undefined,
      big: 12n,
      run: () => 1,
    };
    loop.self = loop;
    const shared = { a: 1 };
    loop.one = shared;
    loop.two = shared;
    render(<JsonViewer label="Data" data={loop} defaultDepth={5} />);
    expect(row(/^when: "2026-01-02T00:00:00.000Z"/)).toBeInTheDocument();
    expect(row(/^nothing: undefined/)).toBeInTheDocument();
    expect(row(/^big: 12/)).toBeInTheDocument();
    expect(row(/^run: ƒ/)).toBeInTheDocument();
    expect(row(/^self: \[Circular\]/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy all" }));
    const copied = JSON.parse(write.mock.calls.at(-1)?.[0] as string);
    expect(copied).toMatchObject({ self: "[Circular]", big: "12", one: shared, two: shared });
  });

  it("draws only part of large data", () => {
    // jsdom has no layout, so give the tree a height.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(400);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
    render(<JsonViewer label="Data" data={Array.from({ length: 5000 }, (_, i) => i)} />);
    expect(screen.getAllByRole("treeitem").length).toBeLessThan(100);
    expect(row(/5000 items/)).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("shows a bare value", () => {
    render(<JsonViewer label="Data" data={null} toolbar={false} />);
    expect(screen.getByRole("treeitem")).toHaveTextContent("null");
  });
});
