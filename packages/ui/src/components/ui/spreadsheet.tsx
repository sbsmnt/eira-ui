"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";

/**
 * A sheet of cells with formulas, for budgets, quotes and anything people would otherwise do in
 * a spreadsheet.
 *
 *   <Spreadsheet
 *     defaultValue={{ A1: "Tickets", B1: "120", A2: "Price", B2: "8.5", B3: "=B1*B2" }}
 *     formats={{ B3: { style: "currency", currency: "EUR" } }}
 *   />
 *
 * The value is what people typed, by address, so it's easy to save. `evaluateSheet` works out
 * the results anywhere, such as on a server.
 *
 * Type to replace a cell, Enter or a double click to edit it. Copy, paste and cut work with
 * other spreadsheets. Drag the corner of a selection to carry on a series or a formula, and the
 * edge of a column to resize it (Alt and the left or right arrow on a keyboard). ⌘Z undoes.
 *
 * Formulas know + - * / ^ & %, comparisons, ranges like A1:B3, fixed references like $A$1, and
 * SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, ROUND, ABS, IF, AND, OR, NOT and CONCAT. They're read
 * by a small parser of their own, and never run as code.
 */

/** What's in each cell, as typed, by address: `{ A1: "Rent", B1: "=B2*12" }`. */
type SheetCells = Record<string, string>;

/** What a cell comes to. Errors are text that starts with #, such as "#DIV/0!". */
type SheetValue = string | number | boolean | null;

type Point = { row: number; column: number };
type Box = { top: number; left: number; bottom: number; right: number };

/* -------------------------------------------------------------------------------------------- */
/* Addresses                                                                                    */
/* -------------------------------------------------------------------------------------------- */

/** 0 → "A", 25 → "Z", 26 → "AA". */
function columnName(index: number): string {
  const rest = Math.floor(index / 26);
  return (rest > 0 ? columnName(rest - 1) : "") + String.fromCharCode(65 + (index % 26));
}

const columnIndex = (name: string) =>
  [...name.toUpperCase()].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;

const addressOf = ({ row, column }: Point) => `${columnName(column)}${row + 1}`;

function pointOf(address: string): Point {
  const [, column = "A", row = "1"] = /^\$?([A-Z]+)\$?(\d+)$/i.exec(address) ?? [];
  return { row: Number(row) - 1, column: columnIndex(column) };
}

const boxOf = (a: Point, b: Point): Box => ({
  top: Math.min(a.row, b.row),
  left: Math.min(a.column, b.column),
  bottom: Math.max(a.row, b.row),
  right: Math.max(a.column, b.column),
});

const REFERENCE = /(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\w(])/gi;

/** A formula as it reads once copied somewhere else. References with a $ stay put. */
function shiftFormula(raw: string, rows: number, columns: number) {
  if (!raw.startsWith("=")) return raw;
  return raw
    .split(/("(?:[^"]|"")*")/)
    .map((part, index) =>
      // Every other part is text in quotes.
      index % 2 === 1
        ? part
        : part.replace(REFERENCE, (_, fixedColumn, column, fixedRow, row) => {
            const nextColumn = columnIndex(column) + (fixedColumn ? 0 : columns);
            const nextRow = Number(row) + (fixedRow ? 0 : rows);
            if (nextColumn < 0 || nextRow < 1) return "#REF!";
            return `${fixedColumn}${columnName(nextColumn)}${fixedRow}${nextRow}`;
          }),
    )
    .join("");
}

/* -------------------------------------------------------------------------------------------- */
/* Formulas                                                                                     */
/* -------------------------------------------------------------------------------------------- */

class SheetError extends Error {}

type Node =
  | { kind: "value"; value: SheetValue }
  | { kind: "cell"; at: Point }
  | { kind: "range"; box: Box }
  | { kind: "call"; name: string; args: Node[] }
  | { kind: "operator"; operator: string; left: Node; right: Node }
  | { kind: "negative" | "percent"; of: Node };

const TOKEN =
  /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|"((?:[^"]|"")*)"|(#(?:REF!|DIV\/0!|VALUE!|NAME\?|CYCLE!|ERROR!))|(\$?[A-Z]{1,3}\$?\d+(?![\w(]))|([A-Z][A-Z0-9.]*)|(<=|>=|<>|[-+*/^&=<>%(),;:]))/iy;

type Token = { type: "number" | "text" | "error" | "cell" | "name" | "sign"; text: string };

function readTokens(source: string) {
  const tokens: Token[] = [];
  const types = ["number", "text", "error", "cell", "name", "sign"] as const;
  TOKEN.lastIndex = 0;
  const text = source.trimEnd();
  while (TOKEN.lastIndex < text.length) {
    const match = TOKEN.exec(text);
    if (!match) throw new SheetError("#ERROR!");
    const index = types.findIndex((_, each) => match[each + 1] !== undefined);
    tokens.push({ type: types[index] ?? "sign", text: match[index + 1] ?? "" });
  }
  return tokens;
}

/** Loosest first. Each level is worked out from left to right. */
const levels = [["=", "<>", "<", ">", "<=", ">="], ["&"], ["+", "-"], ["*", "/"], ["^"]];

function parseFormula(source: string): Node {
  const tokens = readTokens(source);
  let at = 0;
  let depth = 0;
  const peek = () => tokens[at];
  const take = (text: string) => {
    if (peek()?.type !== "sign" || peek()?.text !== text) return false;
    at += 1;
    return true;
  };
  const fail = (): never => {
    throw new SheetError("#ERROR!");
  };

  const level = (index: number): Node => {
    const signs = levels[index];
    if (!signs) return unary();
    let left = level(index + 1);
    for (let next = peek(); next?.type === "sign" && signs.includes(next.text); next = peek()) {
      at += 1;
      left = { kind: "operator", operator: next.text, left, right: level(index + 1) };
    }
    return left;
  };
  const unary = (): Node => {
    // Far deeper than anyone writes, and it stops a long run of brackets from crashing the page.
    depth += 1;
    if (depth > 200) fail();
    let node: Node;
    if (take("-")) node = { kind: "negative", of: unary() };
    else if (take("+")) node = unary();
    else {
      node = single();
      while (take("%")) node = { kind: "percent", of: node };
    }
    depth -= 1;
    return node;
  };
  const single = (): Node => {
    const token = peek();
    if (!token) return fail();
    if (take("(")) {
      const inside = level(0);
      return take(")") ? inside : fail();
    }
    at += 1;
    if (token.type === "number") return { kind: "value", value: Number(token.text) };
    if (token.type === "text") return { kind: "value", value: token.text.replaceAll('""', '"') };
    if (token.type === "error") throw new SheetError(token.text.toUpperCase());
    if (token.type === "cell") {
      const from = pointOf(token.text);
      if (!take(":")) return { kind: "cell", at: from };
      const to = peek();
      if (to?.type !== "cell") return fail();
      at += 1;
      return { kind: "range", box: boxOf(from, pointOf(to.text)) };
    }
    if (token.type !== "name") return fail();
    const name = token.text.toUpperCase();
    if (!take("(")) {
      if (name === "TRUE" || name === "FALSE") return { kind: "value", value: name === "TRUE" };
      throw new SheetError("#NAME?");
    }
    const args: Node[] = [];
    if (take(")")) return { kind: "call", name, args };
    do args.push(level(0));
    while (take(",") || take(";"));
    return take(")") ? { kind: "call", name, args } : fail();
  };

  const tree = level(0);
  return at === tokens.length ? tree : fail();
}

/** What's typed, read as a number if it is one. */
function readTyped(raw: string): SheetValue {
  const text = raw.trim();
  if (text === "") return null;
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(text)) return Number(text);
  if (/^[-+]?(\d+\.?\d*|\.\d+)%$/.test(text)) return Number(text.slice(0, -1)) / 100;
  if (/^(true|false)$/i.test(text)) return text.toLowerCase() === "true";
  return raw;
}

/** Rounds away what binary fractions leave behind, so 0.1 + 0.2 is 0.3. */
const tidy = (number: number) => {
  if (!Number.isFinite(number)) throw new SheetError("#VALUE!");
  return Number(number.toPrecision(15));
};

function toNumber(value: SheetValue) {
  if (value === null) return 0;
  if (typeof value === "boolean") return Number(value);
  const number = typeof value === "number" ? value : readTyped(value);
  if (typeof number !== "number") throw new SheetError("#VALUE!");
  return number;
}

function toBoolean(value: SheetValue) {
  if (typeof value === "string") throw new SheetError("#VALUE!");
  return Boolean(value);
}

const toText = (value: SheetValue) =>
  value === null ? "" : typeof value === "boolean" ? String(value).toUpperCase() : String(value);

type SheetSize = { rows: number; columns: number };

/**
 * Works out every cell on demand: `evaluateSheet(cells)("B3")`. References outside `size`, if
 * you give one, are errors.
 */
function evaluateSheet(cells: SheetCells, size: SheetSize = { rows: 10_000, columns: 702 }) {
  const done = new Map<string, SheetValue | SheetError>();
  const working = new Set<string>();

  const read = (at: Point): SheetValue => {
    if (at.row < 0 || at.row >= size.rows || at.column >= size.columns) {
      throw new SheetError("#REF!");
    }
    const address = addressOf(at);
    const known = done.get(address);
    if (known instanceof SheetError) throw known;
    if (known !== undefined) return known;
    if (working.has(address)) throw new SheetError("#CYCLE!");
    const raw = cells[address] ?? "";
    working.add(address);
    try {
      const value = raw.startsWith("=") ? work(parseFormula(raw.slice(1))) : readTyped(raw);
      done.set(address, value);
      return value;
    } catch (error) {
      // Anything else is a chain of formulas too long to follow.
      const known = error instanceof SheetError ? error : new SheetError("#ERROR!");
      done.set(address, known);
      throw known;
    } finally {
      working.delete(address);
    }
  };

  const spread = (node: Node): SheetValue[] => {
    if (node.kind === "cell") return [read(node.at)];
    if (node.kind !== "range") return [work(node)];
    const { top, left, bottom, right } = node.box;
    if (bottom >= size.rows || right >= size.columns) throw new SheetError("#REF!");
    const values: SheetValue[] = [];
    for (let row = top; row <= bottom; row += 1) {
      for (let column = left; column <= right; column += 1) values.push(read({ row, column }));
    }
    return values;
  };
  /** The numbers among the arguments. Words in cells are passed over, as they're often titles. */
  const numbers = (args: Node[]) =>
    args.flatMap((node) => {
      if (node.kind === "cell" || node.kind === "range") {
        return spread(node).filter((value) => typeof value === "number");
      }
      return toNumber(work(node));
    });

  const work = (node: Node): SheetValue => {
    switch (node.kind) {
      case "value":
        return node.value;
      case "cell":
        return read(node.at);
      case "range":
        throw new SheetError("#VALUE!");
      case "negative":
        return -toNumber(work(node.of));
      case "percent":
        return tidy(toNumber(work(node.of)) / 100);
      case "operator":
        return operate(node.operator, work(node.left), work(node.right));
      case "call":
        return call(node.name, node.args);
    }
  };

  const call = (name: string, args: Node[]): SheetValue => {
    const [first, second, third] = args;
    const sum = (all: number[]) => tidy(all.reduce((total, each) => total + each, 0));
    switch (name) {
      case "SUM":
        return sum(numbers(args));
      case "AVERAGE": {
        const all = numbers(args);
        if (all.length === 0) throw new SheetError("#DIV/0!");
        return tidy(sum(all) / all.length);
      }
      case "MIN":
      case "MAX": {
        const pick = name === "MIN" ? Math.min : Math.max;
        return (
          numbers(args).reduce<number | null>(
            (best, each) => (best === null ? each : pick(best, each)),
            null,
          ) ?? 0
        );
      }
      case "COUNT":
        return args.flatMap(spread).filter((value) => typeof value === "number").length;
      case "COUNTA":
        return args.flatMap(spread).filter((value) => value !== null).length;
      case "AND":
      case "OR": {
        const all = args.flatMap(spread).filter((value) => value !== null);
        return name === "AND" ? all.every(toBoolean) : all.some(toBoolean);
      }
      case "CONCAT":
        return args.flatMap(spread).map(toText).join("");
    }
    if (!first) throw new SheetError(known.has(name) ? "#VALUE!" : "#NAME?");
    switch (name) {
      case "ABS":
        return Math.abs(toNumber(work(first)));
      case "NOT":
        return !toBoolean(work(first));
      case "ROUND": {
        const number = toNumber(work(first));
        const scale = 10 ** Math.trunc(second ? toNumber(work(second)) : 0);
        // Away from zero at the half, as people expect of money.
        return tidy((Math.sign(number) * Math.round(tidy(Math.abs(number) * scale))) / scale);
      }
      case "IF":
        // Only the side that's needed is worked out, so the other can be an error.
        if (toBoolean(work(first))) return second ? work(second) : true;
        return third ? work(third) : false;
    }
    throw new SheetError("#NAME?");
  };

  return (address: string): SheetValue => {
    try {
      return read(pointOf(address));
    } catch (error) {
      return error instanceof SheetError ? error.message : "#ERROR!";
    }
  };
}

const known = new Set(["ABS", "NOT", "ROUND", "IF"]);

function operate(operator: string, left: SheetValue, right: SheetValue): SheetValue {
  switch (operator) {
    case "&":
      return toText(left) + toText(right);
    case "+":
      return tidy(toNumber(left) + toNumber(right));
    case "-":
      return tidy(toNumber(left) - toNumber(right));
    case "*":
      return tidy(toNumber(left) * toNumber(right));
    case "/":
      if (toNumber(right) === 0) throw new SheetError("#DIV/0!");
      return tidy(toNumber(left) / toNumber(right));
    case "^":
      return tidy(toNumber(left) ** toNumber(right));
  }
  // An empty cell is the same as 0, and as no text.
  const words = typeof left === "string" || typeof right === "string";
  const fold = (value: SheetValue) => (words ? toText(value).toLowerCase() : toNumber(value));
  const a = fold(left);
  const b = fold(right);
  if (operator === "=") return a === b;
  if (operator === "<>") return a !== b;
  if (operator === "<") return a < b;
  if (operator === ">") return a > b;
  return operator === "<=" ? a <= b : a >= b;
}

const ERROR = /^#(REF!|DIV\/0!|VALUE!|NAME\?|CYCLE!|ERROR!)$/;

const errorHelp: Record<string, string> = {
  "#REF!": "Points to a cell that isn't there",
  "#DIV/0!": "Divides by zero, or by an empty cell",
  "#VALUE!": "Expected a number here",
  "#NAME?": "There's no function with that name",
  "#CYCLE!": "Goes round in a circle, back to this cell",
  "#ERROR!": "This formula isn't finished",
};

/** Where each reference in a formula points, to light them up while it's being written. */
function boxesIn(raw: string): Box[] {
  if (!raw.startsWith("=")) return [];
  const boxes: Box[] = [];
  const pattern = /(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?(?![\w(])/gi;
  for (const match of raw.replace(/"[^"]*"/g, "").matchAll(pattern)) {
    boxes.push(boxOf(pointOf(match[1] ?? ""), pointOf(match[2] ?? match[1] ?? "")));
  }
  return boxes;
}

/* -------------------------------------------------------------------------------------------- */
/* Filling and the clipboard                                                                    */
/* -------------------------------------------------------------------------------------------- */

/** Carries on a line of cells: a series if the numbers go up evenly, or else round again. */
function continueLine(line: string[], steps: number, down: boolean): string[] {
  const numbers = line.map((raw) => (raw.startsWith("=") ? null : readTyped(raw)));
  const [first, second] = numbers;
  const step = typeof first === "number" && typeof second === "number" ? second - first : null;
  const even =
    step !== null &&
    numbers.every(
      (number, index) =>
        typeof number === "number" &&
        (index === 0 || Math.abs(number - (numbers[index - 1] as number) - step) < 1e-9),
    );
  return Array.from({ length: steps }, (_, index) => {
    if (even) return String(tidy((numbers.at(-1) as number) + step * (index + 1)));
    const turns = Math.floor(index / line.length) + 1;
    const moved = turns * line.length;
    return shiftFormula(line[index % line.length] ?? "", down ? moved : 0, down ? 0 : moved);
  });
}

const toClipboard = (rows: string[][]) =>
  rows
    .map((row) =>
      row
        .map((text) => (/[\t\n"]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text))
        .join("\t"),
    )
    .join("\n");

/** Reads cells as other spreadsheets copy them: tabs, new lines, and quotes around either. */
function fromClipboard(text: string): string[][] {
  const rows: string[][] = [[]];
  const pattern = /(?:"((?:[^"]|"")*)"(?=[\t\r\n]|$)|([^\t\r\n]*))(\t|\r\n|\n|\r|$)/y;
  const source = text.replace(/(\r\n|\n|\r)$/, "");
  while (pattern.lastIndex <= source.length) {
    const match = pattern.exec(source);
    if (!match) break;
    rows.at(-1)?.push(match[1]?.replaceAll('""', '"') ?? match[2] ?? "");
    if (match[3] === "") break;
    if (match[3] !== "\t") rows.push([]);
  }
  return rows;
}

/* -------------------------------------------------------------------------------------------- */
/* The sheet                                                                                    */
/* -------------------------------------------------------------------------------------------- */

const ROW = 32;
const GUTTER = 44;
const COLUMN = 104;
const NARROWEST = 48;

type SpreadsheetProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  value?: SheetCells;
  defaultValue?: SheetCells;
  onValueChange?: (cells: SheetCells) => void;
  /** How many rows. Default 20. */
  rows?: number;
  /** How many columns. Default 8. */
  columns?: number;
  /** Starting widths in pixels, by column letter. Default 104 each. */
  columnWidths?: Record<string, number>;
  /** How to show numbers, by column letter or address: `{ C: { style: "percent" } }`. */
  formats?: Record<string, Intl.NumberFormatOptions>;
  locale?: string;
  readOnly?: boolean;
  /** Shows what's in the cell above the sheet. Default true. */
  formulaBar?: boolean;
  /** Names the sheet for screen readers. Default "Spreadsheet". */
  label?: string;
};

type Editing = { text: string; where: "cell" | "bar" };

const nothing: SheetCells = {};

function Spreadsheet({
  value: valueProp,
  defaultValue = nothing,
  onValueChange,
  rows = 20,
  columns = 8,
  columnWidths,
  formats,
  locale = "en",
  readOnly = false,
  formulaBar = true,
  label = "Spreadsheet",
  className,
  ...props
}: SpreadsheetProps) {
  const reduced = useReducedMotionConfig();
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const cells = valueProp ?? uncontrolled;
  const resultOf = React.useMemo(
    () => evaluateSheet(cells, { rows, columns }),
    [cells, rows, columns],
  );

  const [anchor, setAnchor] = React.useState<Point>({ row: 0, column: 0 });
  const [end, setEnd] = React.useState<Point>({ row: 0, column: 0 });
  const [editing, setEditing] = React.useState<Editing | null>(null);
  const [filling, setFilling] = React.useState<Box | null>(null);
  const [focused, setFocused] = React.useState(false);
  const [widths, setWidths] = React.useState(() =>
    Array.from({ length: columns }, (_, index) => columnWidths?.[columnName(index)] ?? COLUMN),
  );
  const widthOf = (column: number) => widths[column] ?? COLUMN;

  const table = React.useRef<HTMLTableElement>(null);
  const cellInput = React.useRef<HTMLInputElement>(null);
  const dragging = React.useRef<"cells" | "fill" | "rows" | "columns" | null>(null);
  const past = React.useRef<SheetCells[]>([]);
  const future = React.useRef<SheetCells[]>([]);
  const copied = React.useRef<{ text: string; rows: string[][]; from: Point } | null>(null);
  // Leaving the box saves it, except when Enter or Escape has just dealt with it.
  const settled = React.useRef(false);

  const box = boxOf(anchor, end);
  const address = addressOf(anchor);
  const raw = cells[address] ?? "";
  const single = box.top === box.bottom && box.left === box.right;

  const show = (next: SheetCells) => {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };
  /** Changes some cells in one step that can be undone. */
  const write = (changes: SheetCells) => {
    const next = { ...cells };
    let changed = false;
    for (const [at, text] of Object.entries(changes)) {
      if ((next[at] ?? "") === text) continue;
      changed = true;
      if (text === "") delete next[at];
      else next[at] = text;
    }
    if (!changed) return;
    past.current = [...past.current.slice(-99), cells];
    future.current = [];
    show(next);
  };
  const travel = (from: typeof past, to: typeof past) => {
    const next = from.current.pop();
    if (!next) return;
    to.current.push(cells);
    show(next);
  };

  const focusCell = (at: Point, options?: FocusOptions) =>
    table.current?.querySelector<HTMLElement>(`[data-cell="${addressOf(at)}"]`)?.focus(options);
  const within = ({ row, column }: Point): Point => ({
    row: Math.min(rows - 1, Math.max(0, row)),
    column: Math.min(columns - 1, Math.max(0, column)),
  });
  /** Moves to a cell, or stretches the selection to it. */
  const go = (to: Point, stretch = false) => {
    const at = within(to);
    flushSync(() => {
      if (!stretch) setAnchor(at);
      setEnd(at);
    });
    if (stretch) {
      table.current
        ?.querySelector(`[data-cell="${addressOf(at)}"]`)
        ?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    } else focusCell(at);
  };
  const select = (from: Point, to: Point) => {
    flushSync(() => {
      setAnchor(from);
      setEnd(to);
    });
    // The start of a whole row or column can be far out of view. Stay where we are.
    focusCell(from, { preventScroll: true });
  };

  const edit = (text: string, where: Editing["where"] = "cell") => {
    if (readOnly) return;
    settled.current = false;
    // Straight away, so the key that started it lands in the box.
    flushSync(() => {
      setEditing({ text, where });
      setEnd(anchor);
    });
    if (where === "cell") cellInput.current?.focus();
  };
  const finish = (save: boolean, then?: Point) => {
    if (editing && save) write({ [address]: editing.text });
    settled.current = true;
    flushSync(() => setEditing(null));
    if (then) go(then);
  };

  const clear = () => {
    const changes: SheetCells = {};
    for (let row = box.top; row <= box.bottom; row += 1) {
      for (let column = box.left; column <= box.right; column += 1) {
        changes[addressOf({ row, column })] = "";
      }
    }
    write(changes);
  };

  const rawRows = (from: Box) =>
    Array.from({ length: from.bottom - from.top + 1 }, (_, row) =>
      Array.from(
        { length: from.right - from.left + 1 },
        (_, column) => cells[addressOf({ row: from.top + row, column: from.left + column })] ?? "",
      ),
    );

  const fill = (to: Box) => {
    const source = rawRows(box);
    const changes: SheetCells = {};
    if (to.bottom > box.bottom) {
      for (let column = box.left; column <= box.right; column += 1) {
        const line = source.map((row) => row[column - box.left] ?? "");
        continueLine(line, to.bottom - box.bottom, true).forEach((text, index) => {
          changes[addressOf({ row: box.bottom + 1 + index, column })] = text;
        });
      }
    } else if (to.right > box.right) {
      source.forEach((line, row) => {
        continueLine(line, to.right - box.right, false).forEach((text, index) => {
          changes[addressOf({ row: box.top + row, column: box.right + 1 + index })] = text;
        });
      });
    }
    write(changes);
    setEnd({ row: to.bottom, column: to.right });
    setAnchor({ row: box.top, column: box.left });
  };

  /** As far as the cells go in one direction: the end of what's filled in, or the next start. */
  const leap = (from: Point, row: number, column: number): Point => {
    const full = (at: Point) => Boolean(cells[addressOf(at)]);
    const step = (at: Point) => ({ row: at.row + row, column: at.column + column });
    const inside = (at: Point) =>
      at.row >= 0 && at.row < rows && at.column >= 0 && at.column < columns;
    let at = from;
    let next = step(at);
    const through = inside(next) && full(at) && full(next);
    while (inside(next) && (through ? full(next) : true)) {
      at = next;
      if (!through && full(at)) break;
      next = step(at);
    }
    return at;
  };

  const onGridKeyDown = (event: React.KeyboardEvent) => {
    if (editing || !(event.target as HTMLElement).matches("[data-cell]")) return;
    const command = event.metaKey || event.ctrlKey;
    const from = event.shiftKey ? end : anchor;
    const move = (row: number, column: number) => {
      event.preventDefault();
      if (event.altKey) {
        if (column !== 0) resize(anchor.column, widthOf(anchor.column) + column * 8);
        return;
      }
      go(
        command ? leap(from, row, column) : { row: from.row + row, column: from.column + column },
        event.shiftKey,
      );
    };
    switch (event.key) {
      case "ArrowUp":
        return move(-1, 0);
      case "ArrowDown":
        return move(1, 0);
      case "ArrowLeft":
        return move(0, -1);
      case "ArrowRight":
        return move(0, 1);
      case "PageUp":
      case "PageDown":
        event.preventDefault();
        return go(
          { row: from.row + (event.key === "PageUp" ? -10 : 10), column: from.column },
          event.shiftKey,
        );
      case "Home":
        event.preventDefault();
        return go({ row: command ? 0 : from.row, column: 0 }, event.shiftKey);
      case "End":
        event.preventDefault();
        return go({ row: command ? rows - 1 : from.row, column: columns - 1 }, event.shiftKey);
      case "Enter":
      case "F2":
        event.preventDefault();
        return edit(raw);
      case "Escape":
        return setEnd(anchor);
      case "Delete":
      case "Backspace":
        event.preventDefault();
        if (!readOnly) clear();
        return;
    }
    const key = event.key.toLowerCase();
    if (command && key === "a") {
      event.preventDefault();
      select({ row: 0, column: 0 }, { row: rows - 1, column: columns - 1 });
    } else if (command && !readOnly && (key === "z" || key === "y")) {
      event.preventDefault();
      if (key === "y" || event.shiftKey) travel(future, past);
      else travel(past, future);
    } else if (event.key.length === 1 && !command) {
      edit("");
    }
  };

  const resize = (column: number, width: number) =>
    setWidths((now) =>
      Array.from({ length: columns }, (_, index) =>
        index === column ? Math.max(NARROWEST, Math.round(width)) : (now[index] ?? COLUMN),
      ),
    );

  /** The cell or heading an element belongs to. */
  const placeOf = (element: Element | undefined) => {
    const found = element?.closest<HTMLElement>("[data-cell], [data-row], [data-column]");
    if (!found || !table.current?.contains(found)) return null;
    if (found.dataset.cell) return pointOf(found.dataset.cell);
    return { row: Number(found.dataset.row ?? 0), column: Number(found.dataset.column ?? 0) };
  };

  /** While a formula waits for a cell, pressing one writes its address. */
  const takesAddress = editing && /^=(.*[-+*/^&=<>(,;:])?\s*$/.test(editing.text);

  const onPointerDown = (event: React.PointerEvent) => {
    const target = event.target as HTMLElement;
    if (event.button !== 0 || target.closest("input, [data-resize]")) return;
    const at = placeOf(target);
    const cell = target.closest<HTMLElement>("[data-cell]");
    if (takesAddress && cell && at) {
      event.preventDefault();
      setEditing({ ...editing, text: editing.text + addressOf(at) });
      return;
    }
    // A finger scrolls; its taps arrive as clicks.
    if (event.pointerType === "touch") return;
    event.preventDefault();
    if (editing) finish(true);
    if (target.closest("[data-fill]")) dragging.current = "fill";
    else if (!at) {
      if (!target.closest("[data-corner]")) return;
      select({ row: 0, column: 0 }, { row: rows - 1, column: columns - 1 });
      return;
    } else if (target.closest("[data-row]")) {
      dragging.current = "rows";
      select({ row: at.row, column: 0 }, { row: at.row, column: columns - 1 });
    } else if (target.closest("[data-column]")) {
      dragging.current = "columns";
      select({ row: 0, column: at.column }, { row: rows - 1, column: at.column });
    } else {
      dragging.current = "cells";
      go(at, event.shiftKey);
    }
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (!dragging.current) return;
    // Let go of somewhere we couldn't see.
    if (event.buttons === 0) return onPointerUp();
    // The corner being dragged is on top, so look for the cell beneath it.
    const at = placeOf(
      document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((element) => element.closest("[data-cell], [data-row], [data-column]")),
    );
    if (!at) return;
    // Only once it's really a drag, as a captured press can't become a double click.
    if (at.row !== anchor.row || at.column !== anchor.column) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (dragging.current === "cells") setEnd(at);
    else if (dragging.current === "rows") setEnd({ row: at.row, column: columns - 1 });
    else if (dragging.current === "columns") setEnd({ row: rows - 1, column: at.column });
    else {
      // Along one direction only, whichever the pointer has gone further in.
      const down = at.row - box.bottom;
      const across = at.column - box.right;
      if (Math.max(down, across) <= 0) setFilling(null);
      else if (down >= across) setFilling({ ...box, bottom: at.row });
      else setFilling({ ...box, right: at.column });
    }
  };

  const onPointerUp = () => {
    if (dragging.current === "fill" && filling) fill(filling);
    dragging.current = null;
    setFilling(null);
  };

  const onCopy = (event: React.ClipboardEvent, cut: boolean) => {
    if (editing || !(event.target as HTMLElement).matches("[data-cell]")) return;
    event.preventDefault();
    const shown = Array.from({ length: box.bottom - box.top + 1 }, (_, row) =>
      Array.from({ length: box.right - box.left + 1 }, (_, column) =>
        toText(resultOf(addressOf({ row: box.top + row, column: box.left + column }))),
      ),
    );
    const text = toClipboard(shown);
    event.clipboardData.setData("text/plain", text);
    // Results go to other apps. Here, the formulas are kept to paste again.
    copied.current = { text, rows: rawRows(box), from: { row: box.top, column: box.left } };
    if (cut && !readOnly) clear();
  };

  const onPaste = (event: React.ClipboardEvent) => {
    if (editing || readOnly || !(event.target as HTMLElement).matches("[data-cell]")) return;
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    if (text === "") return;
    const own = copied.current && copied.current.text === text.replaceAll("\r\n", "\n");
    const source = own && copied.current ? copied.current.rows : fromClipboard(text);
    const height = source.length;
    const width = Math.max(...source.map((row) => row.length));
    // One cell pasted over several fills them all.
    const down = height === 1 && width === 1 ? box.bottom - box.top + 1 : height;
    const across = height === 1 && width === 1 ? box.right - box.left + 1 : width;
    const changes: SheetCells = {};
    for (let row = 0; row < down && box.top + row < rows; row += 1) {
      for (let column = 0; column < across && box.left + column < columns; column += 1) {
        const at = { row: box.top + row, column: box.left + column };
        const from = { row: row % height, column: column % width };
        const each = source[from.row]?.[from.column] ?? "";
        changes[addressOf(at)] =
          own && copied.current
            ? shiftFormula(
                each,
                at.row - copied.current.from.row - from.row,
                at.column - copied.current.from.column - from.column,
              )
            : each;
      }
    }
    write(changes);
    setAnchor({ row: box.top, column: box.left });
    setEnd(within({ row: box.top + down - 1, column: box.left + across - 1 }));
  };

  const editorProps = {
    value: editing?.text ?? "",
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setEditing({ text: event.target.value, where: editing?.where ?? "cell" }),
    onBlur: () => {
      if (!settled.current && editing) finish(true);
    },
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        const back = event.shiftKey ? -1 : 1;
        finish(true, {
          row: anchor.row + (event.key === "Enter" ? back : 0),
          column: anchor.column + (event.key === "Tab" ? back : 0),
        });
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        finish(false, anchor);
      }
    },
    autoComplete: "off",
    autoCapitalize: "off",
    spellCheck: false,
  };

  const formatter = React.useMemo(() => {
    const made = new Map<string, Intl.NumberFormat>();
    return (at: string) => {
      const key = formats?.[at] ? at : at.replace(/\d+$/, "");
      let format = made.get(key);
      if (!format) {
        format = new Intl.NumberFormat(locale, formats?.[key] ?? { maximumFractionDigits: 10 });
        made.set(key, format);
      }
      return format;
    };
  }, [formats, locale]);

  const lit = editing ? boxesIn(editing.text) : [];
  const inBox = (each: Box, row: number, column: number) =>
    row >= each.top && row <= each.bottom && column >= each.left && column <= each.right;

  const left = (column: number) =>
    GUTTER +
    Array.from({ length: column }, (_, index) => widthOf(index)).reduce((a, b) => a + b, 0);
  const frame = (each: Box) => ({
    x: left(each.left) - 1,
    y: ROW * (each.top + 1) - 1,
    width: left(each.right + 1) - left(each.left) + 1,
    height: ROW * (each.bottom - each.top + 1) + 1,
  });

  const chosen: number[] = [];
  if (!single) {
    for (let row = box.top; row <= box.bottom; row += 1) {
      for (let column = box.left; column <= box.right; column += 1) {
        const value = resultOf(addressOf({ row, column }));
        if (typeof value === "number") chosen.push(value);
      }
    }
  }
  const total = chosen.reduce((sum, each) => sum + each, 0);
  const plain = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const active = resultOf(address);
  const problem = typeof active === "string" && ERROR.test(active) ? errorHelp[active] : null;

  return (
    <div
      data-slot="spreadsheet"
      className={cn(
        "isolate flex max-h-112 w-full min-w-0 flex-col overflow-hidden rounded-lg border bg-surface text-sm text-surface-foreground",
        className,
      )}
      {...props}
    >
      {formulaBar && (
        <div className="flex h-9 shrink-0 items-center border-b">
          <span className="w-16 shrink-0 truncate border-r px-2 text-center text-xs font-medium text-muted-foreground tabular-nums">
            {single
              ? address
              : `${addressOf({ row: box.top, column: box.left })}:${addressOf({ row: box.bottom, column: box.right })}`}
          </span>
          <input
            aria-label={`What's in ${address}`}
            readOnly={readOnly}
            className="h-full min-w-0 flex-1 bg-transparent px-3 font-mono text-[0.8125rem] outline-none focus-visible:bg-accent/40"
            onFocus={() => {
              if (!editing) edit(raw, "bar");
            }}
            {...editorProps}
            value={editing ? editing.text : raw}
          />
        </div>
      )}

      {/* biome-ignore lint/a11y/noStaticElementInteractions: the cells inside take the focus and the keys */}
      <div
        className="relative min-h-0 flex-1 overflow-auto overscroll-x-contain"
        onKeyDown={onGridKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          dragging.current = null;
          setFilling(null);
        }}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
        onDoubleClick={(event) => {
          if ((event.target as HTMLElement).closest("[data-cell]") && !editing) edit(raw);
        }}
        onClick={(event) => {
          if ((event.nativeEvent as PointerEvent).pointerType !== "touch") return;
          const at = (event.target as HTMLElement).closest<HTMLElement>("[data-cell]")?.dataset
            .cell;
          if (!at || takesAddress || (event.target as HTMLElement).closest("input")) return;
          // A second tap on the same cell brings up the keyboard.
          if (at === address && focused && !editing) edit(raw);
          else {
            if (editing) finish(true);
            go(pointOf(at));
          }
        }}
        onCopy={(event) => onCopy(event, false)}
        onCut={(event) => onCopy(event, true)}
        onPaste={onPaste}
      >
        <div className="relative w-fit">
          <table
            ref={table}
            // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: a grid is what an editable table is
            role="grid"
            aria-label={label}
            aria-rowcount={rows + 1}
            aria-colcount={columns + 1}
            aria-multiselectable
            aria-readonly={readOnly || undefined}
            style={{ width: left(columns) }}
            className="table-fixed border-separate border-spacing-0 select-none"
          >
            <colgroup>
              <col style={{ width: GUTTER }} />
              {Array.from({ length: columns }, (_, column) => (
                <col key={columnName(column)} style={{ width: widthOf(column) }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th
                  aria-label="Select everything"
                  data-corner=""
                  style={{ zIndex: 21 + columns }}
                  className="sticky top-0 left-0 h-8 border-r border-b bg-muted p-0"
                />
                {Array.from({ length: columns }, (_, column) => (
                  <th
                    key={columnName(column)}
                    scope="col"
                    data-column={column}
                    // Each above the next, which would cover half of the edge to drag.
                    style={{ zIndex: 20 + columns - column }}
                    className={cn(
                      "sticky top-0 h-8 border-r border-b bg-muted p-0 text-xs font-medium text-muted-foreground transition-colors",
                      column >= box.left && column <= box.right && "bg-accent text-foreground",
                    )}
                  >
                    {columnName(column)}
                    <span
                      data-resize=""
                      aria-hidden="true"
                      onPointerDown={(event) => {
                        event.preventDefault();
                        event.currentTarget.setPointerCapture?.(event.pointerId);
                        event.currentTarget.dataset.from = String(event.clientX - widthOf(column));
                      }}
                      onPointerMove={(event) => {
                        const from = event.currentTarget.dataset.from;
                        if (from) resize(column, event.clientX - Number(from));
                      }}
                      onLostPointerCapture={(event) => {
                        delete event.currentTarget.dataset.from;
                      }}
                      onDoubleClick={() =>
                        resize(column, columnWidths?.[columnName(column)] ?? COLUMN)
                      }
                      className="absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize touch-none after:absolute after:inset-y-1 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:rounded-full hover:after:bg-primary active:after:bg-primary"
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: rows }, (_, row) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a row is its number
                <tr key={row}>
                  <th
                    scope="row"
                    data-row={row}
                    className={cn(
                      "sticky left-0 z-10 h-8 border-r border-b bg-muted p-0 text-xs font-medium text-muted-foreground tabular-nums transition-colors",
                      row >= box.top && row <= box.bottom && "bg-accent text-foreground",
                    )}
                  >
                    {row + 1}
                  </th>
                  {Array.from({ length: columns }, (_, column) => {
                    const at = addressOf({ row, column });
                    const isActive = row === anchor.row && column === anchor.column;
                    const value = resultOf(at);
                    const open = isActive && editing;
                    return (
                      <Cell
                        key={at}
                        address={at}
                        text={
                          open
                            ? editing.text
                            : typeof value === "number"
                              ? formatter(at).format(value)
                              : toText(value)
                        }
                        kind={
                          typeof value === "number"
                            ? "number"
                            : typeof value === "string" && ERROR.test(value)
                              ? "error"
                              : typeof value === "boolean"
                                ? "boolean"
                                : "text"
                        }
                        active={isActive}
                        selected={inBox(box, row, column)}
                        filling={filling !== null && inBox(filling, row, column)}
                        lit={lit.some((each) => inBox(each, row, column))}
                      >
                        {open && editing.where === "cell" && (
                          <input
                            ref={cellInput}
                            aria-label={`Edit ${at}`}
                            {...editorProps}
                            className="absolute top-0 left-0 z-10 field-sizing-content h-[calc(100%+1px)] max-w-80 min-w-full bg-surface px-2 text-left ring-2 ring-primary outline-none select-text"
                          />
                        )}
                      </Cell>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          <motion.div
            aria-hidden="true"
            initial={false}
            animate={frame(filling ?? box)}
            transition={
              // Straight to the pointer while dragging, so it never lags behind.
              reduced || dragging.current
                ? { duration: 0 }
                : { type: "spring", stiffness: 900, damping: 55 }
            }
            className={cn(
              "pointer-events-none absolute top-0 left-0 rounded-[2px] border-2 transition-colors",
              focused || editing ? "border-primary" : "border-muted-foreground/40",
              filling && "border-dashed",
            )}
          >
            {!readOnly && !editing && (
              <span
                data-fill=""
                className="pointer-events-auto absolute -right-1.25 -bottom-1.25 size-2.5 cursor-crosshair touch-none rounded-[2px] border-2 border-surface bg-primary pointer-coarse:hidden"
              />
            )}
          </motion.div>
        </div>
      </div>

      <div className="flex h-8 shrink-0 items-center justify-end gap-4 border-t px-3 text-xs text-muted-foreground tabular-nums">
        {problem && (
          <span role="status" className="mr-auto truncate text-destructive">
            {address}: {problem}
          </span>
        )}
        {chosen.length > 1 && (
          <>
            <span>Average {plain.format(total / chosen.length)}</span>
            <span>Count {chosen.length}</span>
            <span className="font-medium text-foreground">Sum {plain.format(total)}</span>
          </>
        )}
      </div>
    </div>
  );
}

/** Kept as it was unless something about it changes, as there can be thousands. */
const Cell = React.memo(function Cell({
  address,
  text,
  kind,
  active,
  selected,
  filling,
  lit,
  children,
}: {
  address: string;
  text: string;
  kind: "number" | "text" | "boolean" | "error";
  active: boolean;
  selected: boolean;
  filling: boolean;
  lit: boolean;
  children?: React.ReactNode;
}) {
  return (
    <td
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: cells of a grid take the focus
      role="gridcell"
      data-cell={address}
      aria-selected={selected}
      tabIndex={active ? 0 : -1}
      className={cn(
        // Clear of the headings when it scrolls into view.
        "relative h-8 scroll-mt-9 scroll-ml-12 border-r border-b p-0 outline-none",
        selected && !active && "bg-primary/10",
        filling && !selected && "bg-primary/5",
        lit && "bg-chart-3/20",
      )}
    >
      <span
        className={cn(
          "block truncate px-2",
          kind === "number" && "text-right tabular-nums",
          kind === "boolean" && "text-center",
          kind === "error" && "text-center text-destructive",
        )}
      >
        {text}
      </span>
      {children}
    </td>
  );
});

export { evaluateSheet, type SheetCells, type SheetValue, Spreadsheet, type SpreadsheetProps };
