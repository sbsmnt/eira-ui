import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  describeQuery,
  matchesQuery,
  QueryBuilder,
  type QueryField,
  type QueryGroup,
  type QueryRule,
} from "@/components/ui/query-builder";

const fields: QueryField[] = [
  { id: "name", label: "Name", type: "text" },
  { id: "spent", label: "Spent", type: "number", unit: "€" },
  { id: "joined", label: "Joined", type: "date" },
  {
    id: "city",
    label: "City",
    type: "select",
    options: [
      { value: "porto", label: "Porto" },
      { value: "braga", label: "Braga" },
    ],
  },
  { id: "news", label: "Newsletter", type: "boolean" },
];
const all = (...rules: QueryGroup["rules"]): QueryGroup => ({ id: "root", match: "all", rules });
const any = (...rules: QueryGroup["rules"]): QueryGroup => ({ id: "any", match: "any", rules });
const rule = (
  field: string,
  operator: QueryRule["operator"],
  value?: QueryRule["value"],
): QueryRule => ({ id: `${field}-${operator}`, field, operator, value });
const ana = { name: "Ana Prata", spent: 120, joined: "2026-03-09", city: "porto", news: true };

describe("matchesQuery", () => {
  it.each([
    [rule("name", "contains", "PRA"), true],
    [rule("name", "starts", "prata"), false],
    [rule("name", "is", "ana prata"), true],
    [rule("spent", "gt", 120), false],
    [rule("spent", "gte", 120), true],
    [rule("spent", "between", [200, 100]), true],
    [rule("joined", "before", "2026-03-10"), true],
    [rule("joined", "after", "2026-03-09"), false],
    [rule("joined", "between", ["2026-03-01", "2026-03-09"]), true],
    [rule("city", "any", ["braga", "porto"]), true],
    [rule("city", "none", ["porto"]), false],
    [rule("news", "yes"), true],
    [rule("name", "empty"), false],
  ])("%j is %s", (item, expected) => {
    expect(matchesQuery(ana, all(item), fields)).toBe(expected);
  });

  it("goes by the group, and groups inside it", () => {
    const no = rule("spent", "gt", 500);
    const yes = rule("news", "yes");
    expect(matchesQuery(ana, all(yes, no), fields)).toBe(false);
    expect(matchesQuery(ana, any(yes, no), fields)).toBe(true);
    expect(matchesQuery(ana, all(yes, any(no, yes)), fields)).toBe(true);
  });

  it("leaves out rules without a value, and what's missing is never less", () => {
    expect(matchesQuery(ana, any(rule("name", "contains"), any()), fields)).toBe(true);
    expect(matchesQuery(ana, any(rule("name", "contains"), rule("spent", "lt", 5)), fields)).toBe(
      false,
    );
    expect(matchesQuery({}, all(rule("spent", "lt", 5)), fields)).toBe(false);
  });
});

it("describeQuery reads it out", () => {
  const query = all(
    rule("city", "any", ["porto", "braga"]),
    any(rule("spent", "between", [5, 10]), rule("name", "is", "Ana"), rule("name", "starts")),
    any(rule("news", "no")),
  );
  expect(describeQuery(query, fields)).toBe(
    "City is Porto or Braga and (Spent is between 5 and 10 € or Name is “Ana”) and Newsletter is no",
  );
  expect(describeQuery(all(), fields)).toBe("");
});

describe("QueryBuilder", () => {
  it("adds a rule and fills it in", async () => {
    const onValueChange = vi.fn();
    render(<QueryBuilder fields={fields} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Add rule" }));
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Field" })).toHaveFocus());
    await userEvent.type(screen.getByRole("textbox", { name: "Value" }), "Ana");
    expect(onValueChange.mock.lastCall?.[0].rules).toEqual([
      expect.objectContaining({ field: "name", operator: "contains", value: "Ana" }),
    ]);
  });

  it("adds a group that asks the opposite, down to the deepest allowed", async () => {
    render(<QueryBuilder fields={fields} maxDepth={2} />);
    await userEvent.click(screen.getByRole("button", { name: "Add group" }));
    expect(screen.getAllByRole("radio", { name: "any" })[1]).toBeChecked();
    expect(screen.getAllByRole("button", { name: "Add group" })).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Remove group" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Add rule" })).toHaveFocus());
  });

  it("chooses several options, in their order", async () => {
    const onValueChange = vi.fn();
    render(
      <QueryBuilder
        fields={fields}
        defaultValue={all(rule("city", "any"))}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Value: none chosen" }));
    await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Braga" }));
    await userEvent.click(screen.getByRole("menuitemcheckbox", { name: "Porto" }));
    expect(onValueChange.mock.lastCall?.[0].rules[0].value).toEqual(["porto", "braga"]);
  });

  it("switches between all and any", async () => {
    const onValueChange = vi.fn();
    render(<QueryBuilder fields={fields} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "any" }));
    expect(onValueChange).toHaveBeenCalledWith({ id: "root", match: "any", rules: [] });
  });

  it("hands the focus on when a rule is removed", async () => {
    render(
      <QueryBuilder
        fields={fields}
        defaultValue={all(rule("news", "yes"), rule("spent", "gt", 5))}
      />,
    );
    const first = within(screen.getByRole("group", { name: "Rule 1" }));
    await userEvent.click(first.getByRole("button", { name: "Remove rule 1" }));
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName("Remove rule 1"));
  });
});
