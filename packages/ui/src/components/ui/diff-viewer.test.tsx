import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DiffViewer } from "@/components/ui/diff-viewer";

afterEach(() => vi.unstubAllGlobals());

const rows = () =>
  [...document.querySelectorAll<HTMLElement>("tbody tr[data-type]")].map((row) => ({
    type: row.dataset.type,
    text: row.textContent,
  }));
const numbered = (count: number) => Array.from({ length: count }, (_, i) => `line ${i + 1}`);

/** Puts the old and new version back together from what's drawn. */
const versions = () => {
  const read = (skip: string) =>
    [...document.querySelectorAll<HTMLElement>("tbody tr[data-type]")]
      .filter((row) => row.dataset.type !== skip)
      .map((row) =>
        row.querySelector("td:last-child > span:last-child")?.textContent?.replace("\u200b", ""),
      )
      .join("\n");
  return [read("added"), read("removed")];
};

describe("DiffViewer", () => {
  it("shows what was added and removed, with both line numbers", () => {
    render(
      <DiffViewer title="a.txt" oldCode={"one\ntwo\nthree"} newCode={"one\n2\nthree\nfour"} />,
    );
    expect(screen.getByRole("table", { name: "Changes in a.txt" })).toBeInTheDocument();
    expect(screen.getByText("2 added")).toBeInTheDocument();
    expect(screen.getByText("1 removed")).toBeInTheDocument();
    expect(rows().map((row) => row.type)).toEqual(["same", "removed", "added", "same", "added"]);
    expect(rows()[3]?.text).toBe("33three");
    expect(rows()[1]?.text).toContain("Removed: two");
  });

  it("marks only the words that changed", () => {
    render(<DiffViewer oldCode="const total = 1;" newCode="const sum = 1;" />);
    const changed = [...document.querySelectorAll("[data-changed]")].map((el) => el.textContent);
    expect(changed).toEqual(["total", "sum"]);
  });

  it("doesn't mark words in lines with little in common", () => {
    render(<DiffViewer oldCode="apples and pears" newCode="return null;" />);
    expect(document.querySelector("[data-changed]")).toBeNull();
  });

  it("folds unchanged lines and opens them", async () => {
    const before = numbered(30);
    const after = before.with(14, "changed");
    render(<DiffViewer oldCode={before.join("\n")} newCode={after.join("\n")} />);
    expect(rows()).toHaveLength(8);
    await userEvent.click(screen.getByRole("button", { name: "Show 11 unchanged lines" }));
    expect(rows()).toHaveLength(19);
    expect(screen.getByRole("table")).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Show 12 unchanged lines" }));
    expect(rows()).toHaveLength(31);
  });

  it("puts replaced lines side by side", async () => {
    const onViewChange = vi.fn();
    render(<DiffViewer oldCode={"a\nb\nc"} newCode={"a\nx\ny\nc"} onViewChange={onViewChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "Split" }));
    expect(onViewChange).toHaveBeenCalledWith("split");
    const body = [...document.querySelectorAll<HTMLElement>("tbody tr")];
    expect(body).toHaveLength(4);
    expect(within(body[1] as HTMLElement).getByText("b")).toBeInTheDocument();
    expect(within(body[1] as HTMLElement).getByText("x")).toBeInTheDocument();
    expect(body[2]?.textContent).toBe("3Added: +y".replace("Added: +", "+Added: "));
  });

  it("uses one column where there's no room for two", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private callback: (entries: unknown[]) => void) {}
        observe() {
          this.callback([{ contentRect: { width: 320 } }]);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    render(<DiffViewer oldCode="a" newCode="b" defaultView="split" />);
    expect(document.querySelector("[data-slot=diff-viewer]")).toHaveAttribute(
      "data-view",
      "unified",
    );
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });

  it("shows new and deleted files, and no changes", () => {
    const { rerender } = render(<DiffViewer oldCode="" newCode={"a\nb\n"} />);
    expect(rows().map((row) => row.type)).toEqual(["added", "added"]);
    rerender(<DiffViewer oldCode={"a\nb"} newCode="" />);
    expect(rows().map((row) => row.type)).toEqual(["removed", "removed"]);
    rerender(<DiffViewer oldCode="a" newCode="a" />);
    expect(screen.getByText("No changes")).toBeInTheDocument();
    rerender(<DiffViewer oldCode={"a\r\nb"} newCode={"a\nb"} />);
    expect(screen.getByText("Only line endings changed")).toBeInTheDocument();
  });

  it("always adds up to both versions", () => {
    let seed = 7;
    const random = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };
    for (let round = 0; round < 60; round++) {
      const make = () => Array.from({ length: 1 + random(14) }, () => "abcd"[random(4)]).join("\n");
      const [a, b] = [make(), make()];
      if (a === b) continue;
      const { unmount } = render(<DiffViewer oldCode={a} newCode={b} context={Infinity} />);
      expect(versions()).toEqual([a, b]);
      unmount();
    }
  });
});
