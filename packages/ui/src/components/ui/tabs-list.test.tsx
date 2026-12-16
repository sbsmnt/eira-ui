import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { List, ListItem } from "./list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

function Example() {
  return (
    <Tabs defaultValue="overview">
      <TabsList aria-label="Project">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
        <TabsTrigger value="settings" disabled>
          Settings
        </TabsTrigger>
      </TabsList>
      <TabsContent value="overview">Overview panel</TabsContent>
      <TabsContent value="activity">Activity panel</TabsContent>
      <TabsContent value="settings">Settings panel</TabsContent>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("links tabs to panels and switches on click", async () => {
    const user = userEvent.setup();
    render(<Example />);
    expect(screen.getByRole("tablist", { name: "Project" })).toBeInTheDocument();
    const overview = screen.getByRole("tab", { name: "Overview" });
    expect(overview).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Overview" })).toHaveTextContent("Overview panel");

    await user.click(screen.getByRole("tab", { name: "Activity" }));
    expect(screen.getByRole("tab", { name: "Activity" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Activity" })).toHaveTextContent("Activity panel");
    expect(screen.queryByText("Overview panel")).not.toBeInTheDocument();
  });

  it("moves with arrow keys and skips disabled tabs", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(screen.getByRole("tab", { name: "Overview" }));
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Activity" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
  });

  it("draws one indicator, on the selected tab", async () => {
    const user = userEvent.setup();
    render(<Example />);
    const indicators = () =>
      document.querySelectorAll("[data-slot=tabs-trigger] > [aria-hidden=true]");
    expect(indicators()).toHaveLength(1);
    await user.click(screen.getByRole("tab", { name: "Activity" }));
    expect(indicators()).toHaveLength(1);
    expect(screen.getByRole("tab", { name: "Activity" })).toContainElement(
      indicators()[0] as HTMLElement,
    );
  });
});

function Todos() {
  const [items, setItems] = useState([
    { id: 1, text: "Write docs" },
    { id: 2, text: "Ship it" },
  ]);
  return (
    <>
      <button
        type="button"
        onClick={() => setItems((all) => [...all, { id: 3, text: "Celebrate" }])}
      >
        Add
      </button>
      <List aria-label="Todos">
        {items.map((item) => (
          <ListItem
            key={item.id}
            onDismiss={() => setItems((all) => all.filter((i) => i.id !== item.id))}
          >
            {item.text}
            <button
              type="button"
              onClick={() => setItems((all) => all.filter((i) => i.id !== item.id))}
            >
              Remove {item.text}
            </button>
          </ListItem>
        ))}
      </List>
    </>
  );
}

describe("List", () => {
  it("adds and removes items", async () => {
    const user = userEvent.setup();
    render(<Todos />);
    const list = screen.getByRole("list", { name: "Todos" });
    expect(list.querySelectorAll("li")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByText("Celebrate")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove Write docs" }));
    await waitFor(() => expect(screen.queryByText("Write docs")).not.toBeInTheDocument());
    expect(list.querySelectorAll("li")).toHaveLength(2);
  });
});
