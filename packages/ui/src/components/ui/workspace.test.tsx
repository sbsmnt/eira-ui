import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { type Filter, FilterBar, type FilterField, matchesFilters } from "./filter-bar";
import { type Notification, NotificationCenter, NotificationList } from "./notification-center";
import { RichTextEditor } from "./rich-text-editor";

const fields: FilterField[] = [
  {
    id: "status",
    label: "Status",
    type: "select",
    options: [
      { value: "active", label: "Active" },
      { value: "paused", label: "Paused" },
      { value: "archived", label: "Archived" },
    ],
  },
  { id: "price", label: "Price", type: "number", unit: "€" },
  { id: "name", label: "Name", type: "text" },
];

const products = [
  { name: "Canvas tote", status: "active", price: 24 },
  { name: "Linen shirt", status: "paused", price: 68 },
  { name: "Wool socks", status: "active", price: 12 },
];

describe("matchesFilters", () => {
  const run = (filters: Filter[]) =>
    products.filter((product) => matchesFilters(product, filters, fields)).map((p) => p.name);

  it("matches select, number and text filters together", () => {
    expect(run([{ id: "1", field: "status", operator: "is", value: ["active"] }])).toEqual([
      "Canvas tote",
      "Wool socks",
    ]);
    expect(
      run([
        { id: "1", field: "status", operator: "is-not", value: ["paused"] },
        { id: "2", field: "price", operator: "gt", value: 20 },
      ]),
    ).toEqual(["Canvas tote"]);
    expect(run([{ id: "1", field: "name", operator: "contains", value: "SHIRT" }])).toEqual([
      "Linen shirt",
    ]);
    expect(run([{ id: "1", field: "name", operator: "not-contains", value: "o" }])).toEqual([
      "Linen shirt",
    ]);
  });

  it("ignores filters without a value, and matches arrays on any item", () => {
    expect(run([{ id: "1", field: "status", operator: "is", value: [] }])).toHaveLength(3);
    expect(
      matchesFilters({ tags: ["sale", "new"] }, [
        { id: "1", field: "tags", operator: "is", value: ["new"] },
      ]),
    ).toBe(true);
  });
});

describe("FilterBar", () => {
  it("adds a filter from the field list and opens its value", async () => {
    const onValueChange = vi.fn();
    render(<FilterBar fields={fields} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Filter" }));
    await userEvent.click(await screen.findByRole("option", { name: /Status/ }));
    await userEvent.click(await screen.findByRole("option", { name: /Paused/ }));
    expect(onValueChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ field: "status", operator: "is", value: ["paused"] }),
    ]);
    expect(
      screen.getByRole("button", { name: /Status is Paused\. Change value/ }),
    ).toBeInTheDocument();
  });

  it("reads several choices as 'is any of'", () => {
    render(
      <FilterBar
        fields={fields}
        defaultValue={[{ id: "a", field: "status", operator: "is", value: ["active", "paused"] }]}
      />,
    );
    const chip = screen.getByRole("group", { name: "Filters" });
    expect(chip).toHaveTextContent("is any of");
    expect(chip).toHaveTextContent("Active +1");
  });

  it("formats numbers with their unit and removes chips", async () => {
    const onValueChange = vi.fn();
    render(
      <FilterBar
        fields={fields}
        defaultValue={[{ id: "a", field: "price", operator: "gt", value: 1200 }]}
        onValueChange={onValueChange}
        locale="en-US"
      />,
    );
    expect(screen.getByRole("group")).toHaveTextContent("1,200 €");
    await userEvent.click(screen.getByRole("button", { name: "Remove Price filter" }));
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("drops a new filter closed without a value", async () => {
    const onValueChange = vi.fn();
    render(<FilterBar fields={fields} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Filter" }));
    await userEvent.click(await screen.findByRole("option", { name: /Name/ }));
    expect(await screen.findByRole("textbox", { name: "Name" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("clears every filter", async () => {
    const onValueChange = vi.fn();
    render(
      <FilterBar
        fields={fields}
        defaultValue={[{ id: "a", field: "name", operator: "contains", value: "wool" }]}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });
});

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

const notifications: Notification[] = [
  { id: "1", title: "Order #1042 shipped", time: minutesAgo(5) },
  {
    id: "2",
    title: "New comment on Spring sale",
    description: "Looks great!",
    time: minutesAgo(90),
  },
  { id: "3", title: "Weekly report is ready", time: minutesAgo(60 * 24 * 3), read: true },
];

describe("NotificationList", () => {
  it("lists notifications newest first with relative times", () => {
    render(<NotificationList notifications={notifications} locale="en" />);
    const items = within(screen.getAllByRole("tabpanel")[0] as HTMLElement).getAllByRole(
      "listitem",
    );
    expect(items[0]).toHaveTextContent("Order #1042 shipped (unread)");
    expect(items[0]).toHaveTextContent("5 min. ago");
    expect(items[2]).toHaveTextContent("3 days ago");
  });

  it("marks one or all as read, and selects", async () => {
    const onMarkRead = vi.fn();
    const onSelect = vi.fn();
    render(
      <NotificationList
        notifications={notifications}
        onMarkRead={onMarkRead}
        onSelect={onSelect}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /New comment on Spring sale/ }));
    expect(onMarkRead).toHaveBeenLastCalledWith(["2"]);
    expect(onSelect).toHaveBeenCalledWith(notifications[1]);
    await userEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    expect(onMarkRead).toHaveBeenLastCalledWith(["1", "2"]);
  });

  it("dismisses, and shows only unread in the Unread tab", async () => {
    const onDismiss = vi.fn();
    render(<NotificationList notifications={notifications} onDismiss={onDismiss} />);
    await userEvent.click(screen.getAllByRole("button", { name: "Dismiss" })[0] as HTMLElement);
    expect(onDismiss).toHaveBeenCalledWith("1");
    await userEvent.click(screen.getByRole("tab", { name: /Unread/ }));
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getAllByRole("listitem")).toHaveLength(2);
  });

  it("shows the empty text when there's nothing", () => {
    render(<NotificationList notifications={[]} emptyText="Nothing new" />);
    expect(screen.getAllByText("Nothing new")[0]).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark all as read" })).toBeDisabled();
  });
});

describe("NotificationCenter", () => {
  it("names the bell with the unread count and opens the list", async () => {
    render(<NotificationCenter notifications={notifications} />);
    const bell = screen.getByRole("button", { name: "Notifications, 2 unread" });
    await userEvent.click(bell);
    expect(await screen.findByRole("heading", { name: "Notifications" })).toBeInTheDocument();
  });

  it("drops the count when everything is read", () => {
    const { rerender } = render(<NotificationCenter notifications={notifications} />);
    rerender(
      <NotificationCenter notifications={notifications.map((n) => ({ ...n, read: true }))} />,
    );
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
  });
});

describe("RichTextEditor", () => {
  it("is a labelled multi-line text box with its starting HTML", () => {
    render(<RichTextEditor label="Post" defaultValue="<p>Hello <strong>there</strong></p>" />);
    const box = screen.getByRole("textbox", { name: "Post" });
    expect(box).toHaveAttribute("aria-multiline", "true");
    expect(box.querySelector("strong")).toHaveTextContent("there");
    expect(box).not.toHaveAttribute("data-empty");
  });

  it("shows the placeholder only while empty and reports changes as HTML", () => {
    const onValueChange = vi.fn();
    render(<RichTextEditor label="Post" placeholder="Write…" onValueChange={onValueChange} />);
    const box = screen.getByRole("textbox");
    expect(box).toHaveAttribute("data-empty", "true");
    expect(box).toHaveAttribute("data-placeholder", "Write…");
    box.innerHTML = "<p>Hi</p>";
    fireEvent.input(box);
    expect(onValueChange).toHaveBeenLastCalledWith("<p>Hi</p>");
    expect(box).not.toHaveAttribute("data-empty");
  });

  it("runs formatting commands from the fixed toolbar", async () => {
    const execCommand = vi.fn((..._args: unknown[]) => true);
    document.execCommand = execCommand;
    render(<RichTextEditor label="Post" toolbar="fixed" defaultValue="<p>Hello</p>" />);
    const toolbar = screen.getByRole("toolbar", { name: "Post formatting" });
    await userEvent.click(within(toolbar).getByRole("button", { name: "Bold" }));
    expect(execCommand).toHaveBeenCalledWith("bold", false, undefined);
    await userEvent.click(within(toolbar).getByRole("button", { name: "Heading" }));
    expect(execCommand).toHaveBeenCalledWith("formatBlock", false, "h2");
    // @ts-expect-error: restore jsdom's missing command
    delete document.execCommand;
  });

  it("offers only the chosen actions, and moves along with arrow keys", async () => {
    render(<RichTextEditor label="Reply" toolbar="fixed" actions={["bold", "italic", "link"]} />);
    const buttons = within(screen.getByRole("toolbar")).getAllByRole("button");
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Bold",
      "Italic",
      "Link",
    ]);
    act(() => buttons[0]?.focus());
    await userEvent.keyboard("{ArrowRight}");
    expect(buttons[1]).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(buttons[2]).toHaveFocus();
  });

  it("asks for a link address, accepting only web links", async () => {
    const execCommand = vi.fn((..._args: unknown[]) => true);
    document.execCommand = execCommand;
    render(<RichTextEditor label="Post" toolbar="fixed" defaultValue="<p>Hello</p>" />);
    await userEvent.click(screen.getByRole("button", { name: "Link" }));
    const field = await screen.findByRole("textbox", { name: "Link address" });
    await userEvent.type(field, "javascript:alert(1){Enter}");
    expect(execCommand).not.toHaveBeenCalledWith("createLink", false, expect.anything());
    await userEvent.click(screen.getByRole("button", { name: "Link" }));
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Link address" }),
      "example.com{Enter}",
    );
    await waitFor(() =>
      expect(
        execCommand.mock.calls.some(([, , value]) =>
          String(value ?? "").includes("https://example.com/"),
        ),
      ).toBe(true),
    );
    // @ts-expect-error: restore jsdom's missing command
    delete document.execCommand;
  });

  it("moves into the toolbar with Alt+F10", async () => {
    render(<RichTextEditor label="Post" toolbar="fixed" />);
    screen.getByRole("textbox").focus();
    await userEvent.keyboard("{Alt>}{F10}{/Alt}");
    expect(screen.getByRole("button", { name: "Bold" })).toHaveFocus();
  });
});
