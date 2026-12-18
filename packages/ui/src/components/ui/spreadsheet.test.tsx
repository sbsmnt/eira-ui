import { createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { evaluateSheet, type SheetCells, Spreadsheet } from "@/components/ui/spreadsheet";

const work = (formula: string, cells: SheetCells = {}) =>
  evaluateSheet({ ...cells, Z1: formula })("Z1");
const numbers = { A1: "1", A2: "2", A3: "3", B1: "Total", B2: "10%", B3: "" };

describe("evaluateSheet", () => {
  it.each([
    ["=1+2*3", 7],
    ["=(1+2)*3", 9],
    ["=2^3*2", 16],
    ["=-2^2", 4],
    ["=10-2-3", 5],
    ["=50%*8", 4],
    ["=0.1+0.2", 0.3],
    ['="a"&"b"', "ab"],
    ['="say ""hi"""', 'say "hi"'],
    ["=1<2", true],
    ['="Ana"="ana"', true],
    ["=SUM(A1:A3)", 6],
    ["=sum(a1:b3)", 6.1],
    ["=SUM(A1, A3; 10)", 14],
    ["=AVERAGE(A1:A3)", 2],
    ["=MIN(A1:A3)+MAX(A1:A3)", 4],
    ["=COUNT(A1:B3)", 4],
    ["=COUNTA(A1:B3)", 5],
    ["=ROUND(2.345, 2)", 2.35],
    ["=ROUND(-2.5)", -3],
    ["=ROUND(1250, -2)", 1300],
    ['=IF(A1>5, 1/0, "small")', "small"],
    ["=AND(TRUE, 1, A1=1)", true],
    ['=CONCAT(A1:A3, "!")', "123!"],
    ["=B3+1", 1],
    ["=$A$2*2", 4],
    ["=1/0", "#DIV/0!"],
    ["=B1+1", "#VALUE!"],
    ["=NOPE(1)", "#NAME?"],
    ["=1+", "#ERROR!"],
    ["=A1:A3", "#VALUE!"],
    ["=Z1", "#CYCLE!"],
    [`=${"(".repeat(5000)}`, "#ERROR!"],
  ])("%s", (formula, expected) => {
    expect(work(formula, numbers)).toBe(expected);
  });

  it("follows formulas to other formulas, and notices a circle", () => {
    const cells = { A1: "2", A2: "=A1*2", A3: "=A2*2", B1: "=B2", B2: "=B1" };
    expect(evaluateSheet(cells)("A3")).toBe(8);
    expect(evaluateSheet(cells)("B1")).toBe("#CYCLE!");
  });

  it("doesn't reach outside the sheet", () => {
    expect(evaluateSheet({ A1: "=C1" }, { rows: 2, columns: 2 })("A1")).toBe("#REF!");
    expect(evaluateSheet({ A1: "=SUM(A2:ZZZ9999999)" })("A1")).toBe("#REF!");
  });

  it("never runs what's typed", () => {
    expect(work("=alert(1)")).toBe("#NAME?");
    expect(work("=constructor")).toBe("#NAME?");
  });
});

const cell = (address: string) =>
  document.querySelector(`[data-cell="${address}"]`) as HTMLTableCellElement;
const start = async (address: string) => {
  fireEvent.focus(cell(address));
  await userEvent.click(cell("A1"));
  cell("A1").focus();
};

function clipboard(type: "copy" | "cut" | "paste", text = "") {
  const data = { setData: vi.fn(), getData: () => text };
  const event = createEvent[type](document.activeElement as Element, { clipboardData: data });
  fireEvent(document.activeElement as Element, event);
  return data.setData.mock.lastCall?.[1] as string;
}

describe("Spreadsheet", () => {
  it("shows results, with formats", () => {
    render(
      <Spreadsheet
        rows={3}
        columns={3}
        value={{ A1: "1200", A2: "=A1/2", B1: "=A1", B2: "=1/0" }}
        formats={{ B: { style: "currency", currency: "EUR" } }}
      />,
    );
    expect(cell("A2")).toHaveTextContent("600");
    expect(cell("B1")).toHaveTextContent("€1,200.00");
    expect(cell("B2")).toHaveTextContent("#DIV/0!");
  });

  it("types, moves on and works it out", async () => {
    const onValueChange = vi.fn();
    render(<Spreadsheet rows={4} columns={3} onValueChange={onValueChange} />);
    await start("A1");
    await userEvent.keyboard("12{Enter}30{Enter}=SUM(A1:A2){Enter}");
    expect(onValueChange.mock.lastCall?.[0]).toEqual({ A1: "12", A2: "30", A3: "=SUM(A1:A2)" });
    expect(cell("A3")).toHaveTextContent("42");
    expect(cell("A4")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{Enter}{Backspace}1{Escape}");
    expect(cell("A2")).toHaveTextContent("30");
    expect(cell("A2")).toHaveFocus();
  });

  it("clears a selection, undoes and redoes", async () => {
    render(<Spreadsheet rows={3} columns={3} defaultValue={{ A1: "1", A2: "2", B1: "3" }} />);
    await start("A1");
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}{Delete}");
    expect(cell("A1")).toHaveTextContent("");
    expect(cell("B1")).toHaveTextContent("3");
    await userEvent.keyboard("{Meta>}z{/Meta}");
    expect(cell("A2")).toHaveTextContent("2");
    await userEvent.keyboard("{Meta>}{Shift>}z{/Shift}{/Meta}");
    expect(cell("A2")).toHaveTextContent("");
  });

  it("adds up what's selected", async () => {
    render(<Spreadsheet rows={3} columns={3} defaultValue={{ A1: "1", A2: "2", A3: "x" }} />);
    await start("A1");
    await userEvent.keyboard("{Meta>}a{/Meta}");
    expect(screen.getByText("Sum 3")).toBeInTheDocument();
    expect(screen.getByText("Average 1.5")).toBeInTheDocument();
  });

  it("copies results out, and formulas within", async () => {
    const onValueChange = vi.fn();
    render(
      <Spreadsheet
        rows={4}
        columns={4}
        defaultValue={{ A1: "2", A2: "5", B1: "=A1*$A$1" }}
        onValueChange={onValueChange}
      />,
    );
    await start("A1");
    await userEvent.keyboard("{ArrowRight}");
    const text = clipboard("copy");
    expect(text).toBe("4");
    await userEvent.keyboard("{ArrowDown}");
    clipboard("paste", text);
    expect(onValueChange.mock.lastCall?.[0].B2).toBe("=A2*$A$1");
    expect(cell("B2")).toHaveTextContent("10");
  });

  it("takes cells from another spreadsheet, as far as there's room", async () => {
    const onValueChange = vi.fn();
    render(<Spreadsheet rows={2} columns={2} onValueChange={onValueChange} />);
    await start("A1");
    clipboard("paste", 'one\t"two\nlines"\tthree\r\n4\t5\r\n6\r\n');
    expect(onValueChange.mock.lastCall?.[0]).toEqual({
      A1: "one",
      B1: "two\nlines",
      A2: "4",
      B2: "5",
    });
  });

  it("can't be changed when it's read only", async () => {
    const onValueChange = vi.fn();
    render(
      <Spreadsheet
        readOnly
        rows={2}
        columns={2}
        value={{ A1: "1" }}
        onValueChange={onValueChange}
      />,
    );
    await start("A1");
    await userEvent.keyboard("9{Enter}{Delete}");
    clipboard("paste", "7");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("edits from the bar above, and says what's wrong", async () => {
    render(<Spreadsheet rows={2} columns={2} defaultValue={{ A1: "1" }} />);
    await start("A1");
    const bar = screen.getByRole("textbox", { name: "What's in A1" });
    expect(bar).toHaveValue("1");
    await userEvent.clear(bar);
    await userEvent.type(bar, "=1/0");
    await userEvent.keyboard("{Enter}{ArrowUp}");
    await waitFor(() => expect(cell("A1")).toHaveTextContent("#DIV/0!"));
    expect(screen.getByRole("status")).toHaveTextContent("Divides by zero");
  });
});
