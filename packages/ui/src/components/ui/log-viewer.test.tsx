import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnsiText, LogViewer, parseAnsi } from "@/components/ui/log-viewer";

const ROW = 22;

// jsdom has no layout: rows are 22px tall in a 220px window, 10 at a time.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.hasAttribute("data-index") ? ROW : 220;
  });
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(220);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    const inner = this.firstElementChild as HTMLElement | null;
    const rows = this.querySelectorAll("[data-index]").length;
    const pad = (value?: string) => Number.parseFloat(value ?? "0") || 0;
    return rows * ROW + pad(inner?.style.paddingTop) + pad(inner?.style.paddingBottom);
  });
  Element.prototype.scrollTo = function (this: Element, options?: ScrollToOptions | number) {
    if (typeof options !== "object") return;
    this.scrollTop = options.top ?? 0;
    fireEvent.scroll(this);
  } as typeof Element.prototype.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

const log = () => screen.getByRole("log");
const scrollTo = (top: number) => {
  log().scrollTop = top;
  fireEvent.scroll(log());
};
const lines = (count: number) => Array.from({ length: count }, (_, i) => `line ${i + 1}`);
const view = (list: string[]) => (
  <MotionConfig reducedMotion="always">
    <LogViewer label="Build" lines={list} />
  </MotionConfig>
);

describe("parseAnsi", () => {
  const codes = (text: string) => parseAnsi(text).map((s) => [s.text, s.className ?? ""]);

  it("turns codes into styles, and back to normal", () => {
    expect(codes("a\x1b[1;31mb\x1b[22mc\x1b[0md")).toEqual([
      ["a", ""],
      ["b", "text-red-700 dark:text-red-400 font-semibold"],
      ["c", "text-red-700 dark:text-red-400"],
      ["d", ""],
    ]);
  });

  it("understands 256 colours and any colour", () => {
    expect(parseAnsi("\x1b[38;5;196mx")[0]?.style?.color).toContain("rgb(255 0 0)");
    expect(parseAnsi("\x1b[38;5;244mx")[0]?.style?.color).toContain("rgb(128 128 128)");
    expect(parseAnsi("\x1b[48;2;1;2;3mx")[0]?.style?.backgroundColor).toContain("rgb(1 2 3)");
    expect(codes("\x1b[38;5;1mx")[0]?.[1]).toContain("text-red-700");
  });

  it("drops other codes, and keeps the last state of a redrawn line", () => {
    const plain = (text: string) =>
      parseAnsi(text)
        .map((s) => s.text)
        .join("");
    expect(plain("\x1b[2K\x1b[1Gdone")).toBe("done");
    expect(plain("\x1b]8;;https://example.com\x07link\x1b]8;;\x07")).toBe("link");
    expect(plain("10%\r50%\r100%\r\n")).toBe("100%");
  });

  it("shows on its own", () => {
    render(<AnsiText>{"\x1b[32mok\x1b[0m done"}</AnsiText>);
    expect(screen.getByText("ok")).toHaveClass("text-emerald-700");
  });
});

describe("LogViewer", () => {
  it("draws only the lines in view, starting from the newest", async () => {
    render(view(lines(5000)));
    expect(await screen.findByText("line 5000")).toBeInTheDocument();
    expect(screen.queryByText("line 1")).not.toBeInTheDocument();
    expect(document.querySelectorAll("[data-index]").length).toBeLessThan(60);
  });

  it("follows new lines until you scroll up, then counts them", async () => {
    const { rerender } = render(view(lines(100)));
    rerender(view(lines(101)));
    expect(await screen.findByText("line 101")).toBeInTheDocument();
    scrollTo(500);
    expect(await screen.findByRole("button", { name: "Jump to latest" })).toBeInTheDocument();
    rerender(view(lines(104)));
    const jump = await screen.findByRole("button", { name: "3 new lines" });
    expect(log().scrollTop).toBe(500);
    await userEvent.click(jump);
    expect(await screen.findByText("line 104")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("button", { name: /new line/ })).toBeNull());
  });

  it("starts from the top without follow", () => {
    render(<LogViewer label="Build" lines={lines(500)} follow={false} />);
    expect(screen.getByText("line 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Jump to latest" })).toBeInTheDocument();
  });

  it("reads levels from the text and filters by them", async () => {
    render(
      <LogViewer
        label="Build"
        lines={[
          "ERROR it broke",
          "[warn] careful",
          "\x1b[31mERROR\x1b[0m again",
          "no errors here",
          { text: "given", level: "info" },
          'level=debug msg="x"',
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Errors, 2" }));
    expect(document.querySelectorAll("[data-index]")).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Warnings, 1" }));
    expect(document.querySelectorAll("[data-index]")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Info, 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Debug, 1" })).toBeInTheDocument();
  });

  it("searches, steps through matches and shows only those", async () => {
    render(<LogViewer label="Build" lines={["a cat", "a dog", "\x1b[1mCa\x1b[0mt", "a bird"]} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Search Build" }), "cat");
    expect(await screen.findByText("1 of 2")).toBeInTheDocument();
    // The match runs across a change of style.
    expect([...document.querySelectorAll("mark")].map((el) => el.textContent)).toEqual([
      "cat",
      "Ca",
      "t",
    ]);
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("2 of 2")).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("1 of 2")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Only matches" }));
    expect(document.querySelectorAll("[data-index]")).toHaveLength(2);
  });

  it("copies the lines without their codes", async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, "writeText");
    render(<LogViewer label="Build" lines={["\x1b[32mok\x1b[0m", "done"]} />);
    await user.click(screen.getByRole("button", { name: "Copy lines" }));
    expect(write).toHaveBeenCalledWith("ok\ndone");
  });

  it("numbers lines from firstLine, and says when it's empty", () => {
    const { rerender } = render(<LogViewer label="Build" lines={["a"]} firstLine={301} />);
    expect(screen.getByText("301")).toBeInTheDocument();
    act(() => rerender(<LogViewer label="Build" lines={[]} />));
    expect(screen.getByText("Waiting for output…")).toBeInTheDocument();
  });
});
