import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SpeedDial } from "@/components/ui/speed-dial";

const onNote = vi.fn();
const actions = [
  { label: "Note", icon: "n", onSelect: onNote },
  { label: "Photo", icon: "p", onSelect: vi.fn() },
  { label: "Site", icon: "s", href: "#site" },
];
const trigger = () => screen.getByRole("button", { name: "Create" });
const closed = () => waitFor(() => expect(screen.queryByRole("menuitem")).toBeNull());

describe("SpeedDial", () => {
  it("opens, runs an action and closes", async () => {
    render(<SpeedDial label="Create" actions={actions} />);
    expect(screen.queryByRole("menuitem")).toBeNull();
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);
    expect(screen.getByRole("menuitem", { name: "Site" })).toHaveAttribute("href", "#site");
    await userEvent.click(screen.getByRole("menuitem", { name: "Note" }));
    expect(onNote).toHaveBeenCalledOnce();
    expect(trigger()).toHaveFocus();
    await closed();
  });

  it("works from the keyboard, the way the actions lie", async () => {
    render(<SpeedDial label="Create" actions={actions} />);
    act(() => trigger().focus());
    await userEvent.keyboard("{Enter}");
    const item = (name: string) => screen.getByRole("menuitem", { name });
    expect(item("Note")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(item("Photo")).toHaveFocus();
    await userEvent.keyboard("{End}{ArrowUp}");
    expect(item("Site")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(item("Photo")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(trigger()).toHaveFocus();
    await closed();
  });

  it("opens downwards from a top corner", async () => {
    render(<SpeedDial label="Create" actions={actions} corner="top-left" />);
    act(() => trigger().focus());
    await userEvent.keyboard("{Enter}{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Photo" })).toHaveFocus();
  });

  it("follows the curve of an arc", async () => {
    render(<SpeedDial label="Create" actions={actions} shape="arc" />);
    act(() => trigger().focus());
    await userEvent.keyboard("{Enter}{ArrowLeft}");
    expect(screen.getByRole("menuitem", { name: "Photo" })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Site" })).toHaveFocus();
  });

  it("closes when you click elsewhere", async () => {
    render(
      <>
        <p>Page</p>
        <SpeedDial label="Create" actions={actions} defaultOpen />
      </>,
    );
    await userEvent.click(screen.getByText("Page"));
    await closed();
  });

  it("doesn't run a disabled action", async () => {
    const onSelect = vi.fn();
    render(
      <SpeedDial
        label="Create"
        defaultOpen
        actions={[{ label: "Note", icon: "n", onSelect, disabled: true }]}
      />,
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "Note" }));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("menuitem")).toBeInTheDocument();
  });
});
