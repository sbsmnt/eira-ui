import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Rating } from "./rating";
import { Timeline, TimelineItem } from "./timeline";
import { type TreeNode, TreeView } from "./tree-view";

const files: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      { id: "app", label: "app.tsx" },
      {
        id: "lib",
        label: "lib",
        children: [
          { id: "utils", label: "utils.ts" },
          { id: "motion", label: "motion.ts" },
        ],
      },
    ],
  },
  { id: "readme", label: "README.md" },
  { id: "locked", label: "secrets.env", disabled: true },
];

describe("TreeView", () => {
  it("renders a tree with one tab stop", () => {
    render(<TreeView label="Files" items={files} />);
    const tree = screen.getByRole("tree", { name: "Files" });
    const items = within(tree).getAllByRole("treeitem");
    // Closed branches hide their children.
    expect(items.map((item) => item.getAttribute("aria-level"))).toEqual(["1", "1", "1"]);
    expect(items.filter((item) => item.tabIndex === 0)).toHaveLength(1);
    expect(items[0]).toHaveAttribute("aria-expanded", "false");
    expect(items[1]).not.toHaveAttribute("aria-expanded");
    expect(items[0]).toHaveAttribute("aria-posinset", "1");
    expect(items[0]).toHaveAttribute("aria-setsize", "3");
  });

  it("opens and closes branches with a click", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(<TreeView label="Files" items={files} onSelectedChange={onSelectedChange} />);
    await user.click(screen.getByText("src"));
    expect(screen.getByRole("treeitem", { name: /^src/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("app.tsx")).toBeInTheDocument();
    expect(onSelectedChange).toHaveBeenLastCalledWith(
      "src",
      expect.objectContaining({ id: "src" }),
    );
    await user.click(screen.getByText("src"));
    await waitFor(() => expect(screen.queryByText("app.tsx")).toBeNull());
  });

  it("moves with the arrow keys, Home and End, and opens with Right", async () => {
    const user = userEvent.setup();
    render(<TreeView label="Files" items={files} />);
    await user.tab();
    const src = screen.getByRole("treeitem", { name: /^src/ });
    expect(src).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(src).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("treeitem", { name: "app.tsx" })).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowRight}{ArrowRight}");
    expect(screen.getByRole("treeitem", { name: "utils.ts" })).toHaveFocus();
    // Left from a leaf goes to its parent, and again closes it.
    await user.keyboard("{ArrowLeft}");
    const lib = screen.getByRole("treeitem", { name: /^lib/ });
    expect(lib).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(lib).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{End}");
    expect(screen.getByRole("treeitem", { name: "secrets.env" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(src).toHaveFocus();
  });

  it("jumps to an item by typing, and opens every sibling with *", async () => {
    const user = userEvent.setup();
    render(<TreeView label="Files" items={files} />);
    await user.tab();
    await user.keyboard("r");
    expect(screen.getByRole("treeitem", { name: "README.md" })).toHaveFocus();
    await user.keyboard("{Home}*");
    expect(screen.getByRole("treeitem", { name: /^src/ })).toHaveAttribute("aria-expanded", "true");
  });

  it("selects with Enter and ignores disabled items", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(<TreeView label="Files" items={files} onSelectedChange={onSelectedChange} />);
    await user.tab();
    await user.keyboard("{End}{Enter}");
    expect(onSelectedChange).not.toHaveBeenCalled();
    await user.keyboard("{ArrowUp}{Enter}");
    expect(onSelectedChange).toHaveBeenLastCalledWith("readme", expect.anything());
    expect(screen.getByRole("treeitem", { name: "README.md" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("checks a whole branch, and shows a branch with some checked as mixed", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <TreeView
        label="Files"
        items={files}
        checkable
        defaultExpanded={["src", "lib"]}
        onCheckedChange={onCheckedChange}
      />,
    );
    const src = screen.getByRole("treeitem", { name: /^src/ });
    await user.click(within(src).getAllByRole("checkbox", { hidden: true })[0] as HTMLElement);
    expect(onCheckedChange).toHaveBeenLastCalledWith(["app", "utils", "motion"]);
    expect(src).toHaveAttribute("aria-checked", "true");
    // Space on a leaf unchecks just that leaf.
    screen.getByRole("treeitem", { name: "utils.ts" }).focus();
    await user.keyboard(" ");
    expect(src).toHaveAttribute("aria-checked", "mixed");
    expect(screen.getByRole("treeitem", { name: /^lib/ })).toHaveAttribute("aria-checked", "mixed");
  });
});

describe("Timeline", () => {
  it("lists events in order with their status and time", () => {
    render(
      <Timeline animate={false}>
        <TimelineItem title="Order placed" time="09:12" dateTime="2026-03-02T09:12">
          Paid by card.
        </TimelineItem>
        <TimelineItem status="current" title="Out for delivery" />
        <TimelineItem status="upcoming" title="Delivered" />
      </Timeline>,
    );
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Order placed, done");
    expect(items[0]?.querySelector("time")).toHaveAttribute("dateTime", "2026-03-02T09:12");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[2]).toHaveTextContent("Delivered, not yet");
  });

  it("marks a failed event and runs sideways", () => {
    render(
      <Timeline orientation="horizontal" animate={false}>
        <TimelineItem title="Build" />
        <TimelineItem status="error" title="Deploy" />
      </Timeline>,
    );
    expect(screen.getByRole("list")).toHaveAttribute("data-orientation", "horizontal");
    expect(screen.getAllByRole("listitem")[1]).toHaveAttribute("data-status", "error");
    expect(screen.getByText("Deploy")).toHaveClass("text-destructive");
  });
});

describe("Rating", () => {
  it("is a slider named and described for screen readers", () => {
    render(<Rating label="Rate this recipe" defaultValue={3} />);
    const slider = screen.getByRole("slider", { name: "Rate this recipe" });
    expect(slider).toHaveAttribute("aria-valuenow", "3");
    expect(slider).toHaveAttribute("aria-valuemax", "5");
    expect(slider).toHaveAttribute("aria-valuetext", "3 out of 5 stars");
  });

  it("sets a score with a click, and clears it with a second click", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<Rating label="Rate" onValueChange={onValueChange} />);
    const stars = container.querySelectorAll("[data-star]");
    await user.click(stars[3] as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith(4);
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "4");
    await user.click(stars[3] as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("keeps the score on a second click without allowClear", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(
      <Rating label="Rate" defaultValue={2} allowClear={false} onValueChange={onValueChange} />,
    );
    await user.click(container.querySelectorAll("[data-star]")[1] as HTMLElement);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("steps with the keyboard, in halves when asked", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Rating label="Rate" step={0.5} defaultValue={2} onValueChange={onValueChange} />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith(2.5);
    await user.keyboard("{End}");
    expect(onValueChange).toHaveBeenLastCalledWith(5);
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenCalledTimes(2);
    await user.keyboard("{Home}");
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("shows a read-only score as an image", () => {
    render(<Rating label="Average rating" value={4.5} step={0.5} readOnly />);
    expect(
      screen.getByRole("img", { name: "Average rating: 4.5 out of 5 stars" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("ignores input when disabled, and sends its score with a form", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <Rating label="Rate" name="score" defaultValue={3} disabled onValueChange={onValueChange} />
      </form>,
    );
    await user.click(container.querySelectorAll("[data-star]")[0] as HTMLElement);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("slider")).toHaveAttribute("aria-disabled", "true");
    expect(container.querySelector('input[name="score"]')).toHaveValue("3");
  });
});
