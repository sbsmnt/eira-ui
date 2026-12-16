import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Checkbox } from "./checkbox";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./hover-card";
import { ScrollArea } from "./scroll-area";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useRowSelection,
  useTableSort,
} from "./table";

const people = [
  { id: 1, name: "Item 10", score: 3 },
  { id: 2, name: "item 2", score: 9 },
  { id: 3, name: "Item 1", score: null },
];

function People() {
  const { rows, sortProps } = useTableSort(people);
  const selection = useRowSelection(rows.map((row) => row.id));
  return (
    <Table>
      <TableCaption>{selection.count} selected</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>
            <Checkbox
              aria-label="Select all"
              checked={selection.allChecked}
              onCheckedChange={(checked) => selection.toggleAll(checked === true)}
            />
          </TableHead>
          <TableHead {...sortProps("name")}>Name</TableHead>
          <TableHead {...sortProps("score")}>Score</TableHead>
          <TableHead>Note</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id} selected={selection.isSelected(row.id)}>
            <TableCell>
              <Checkbox
                aria-label={`Select ${row.name}`}
                checked={selection.isSelected(row.id)}
                onCheckedChange={(checked) => selection.toggle(row.id, checked === true)}
              />
            </TableCell>
            <TableCell>{row.name}</TableCell>
            <TableCell>{row.score ?? "–"}</TableCell>
            <TableCell />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const names = () =>
  within(screen.getAllByRole("rowgroup")[1] as HTMLElement)
    .getAllByRole("row")
    .map((row) => row.children[1]?.textContent);

describe("Table", () => {
  it("sorts ascending, descending, then back to the original order", async () => {
    const user = userEvent.setup();
    render(<People />);
    const name = screen.getByRole("columnheader", { name: "Name" });
    expect(name).toHaveAttribute("aria-sort", "none");
    expect(screen.getByRole("columnheader", { name: "Note" })).not.toHaveAttribute("aria-sort");
    const button = within(name).getByRole("button");
    await user.click(button);
    // Natural, case-insensitive order: 1, 2, 10.
    expect(names()).toEqual(["Item 1", "item 2", "Item 10"]);
    expect(name).toHaveAttribute("aria-sort", "ascending");
    await user.click(button);
    expect(names()).toEqual(["Item 10", "item 2", "Item 1"]);
    expect(name).toHaveAttribute("aria-sort", "descending");
    await user.click(button);
    expect(name).toHaveAttribute("aria-sort", "none");
    expect(names()).toEqual(people.map((person) => person.name));
  });

  it("keeps empty values last and switches columns", async () => {
    const user = userEvent.setup();
    render(<People />);
    const score = within(screen.getByRole("columnheader", { name: "Score" })).getByRole("button");
    await user.click(score);
    expect(names()).toEqual(["Item 10", "item 2", "Item 1"]);
    await user.click(score);
    // Descending, and the row with no score stays last.
    expect(names()).toEqual(["item 2", "Item 10", "Item 1"]);
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "none");
  });

  it("selects rows one by one and all at once", async () => {
    const user = userEvent.setup();
    render(<People />);
    const all = screen.getByRole("checkbox", { name: "Select all" });
    await user.click(screen.getByRole("checkbox", { name: "Select item 2" }));
    expect(all).toHaveAttribute("data-state", "indeterminate");
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select item 2" }).closest("tr")).toHaveAttribute(
      "data-state",
      "selected",
    );
    await user.click(all);
    expect(screen.getByText("3 selected")).toBeInTheDocument();
    expect(all).toHaveAttribute("data-state", "checked");
    await user.click(all);
    expect(screen.getByText("0 selected")).toBeInTheDocument();
  });
});

describe("HoverCard", () => {
  it("opens on keyboard focus and closes on blur", async () => {
    const user = userEvent.setup();
    render(
      <>
        <HoverCard openDelay={0} closeDelay={0}>
          <HoverCardTrigger href="#ana">@ana</HoverCardTrigger>
          <HoverCardContent>Ana Silva, designer</HoverCardContent>
        </HoverCard>
        <button type="button">Elsewhere</button>
      </>,
    );
    await user.tab();
    expect(await screen.findByText("Ana Silva, designer")).toBeInTheDocument();
    await user.tab();
    await waitFor(() => expect(screen.queryByText("Ana Silva, designer")).not.toBeInTheDocument());
  });
});

describe("ScrollArea", () => {
  it("wraps its content in a scrolling viewport with edge fades", () => {
    render(
      <ScrollArea className="h-20" viewportClassName="pr-3">
        <p>Long content</p>
      </ScrollArea>,
    );
    const viewport = document.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]");
    expect(viewport).toContainElement(screen.getByText("Long content"));
    expect(viewport).toHaveClass("pr-3");
    expect(viewport?.style.getPropertyValue("--fade-bottom")).toBe("0px");
  });

  it("leaves the mask off when fade is false", () => {
    render(
      <ScrollArea fade={false}>
        <p>Content</p>
      </ScrollArea>,
    );
    const viewport = document.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]");
    expect(viewport?.style.getPropertyValue("--fade-bottom")).toBe("");
  });
});
