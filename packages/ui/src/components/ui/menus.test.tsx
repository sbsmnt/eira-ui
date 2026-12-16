import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "./command";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "./context-menu";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Kbd, KbdGroup } from "./kbd";

describe("Kbd", () => {
  it("presses down while its key is held when listening", () => {
    render(
      <KbdGroup>
        <Kbd listen>⌘</Kbd>
        <Kbd listen>K</Kbd>
        <Kbd>Esc</Kbd>
      </KbdGroup>,
    );
    const [cmd, k, esc] = ["⌘", "K", "Esc"].map((text) => screen.getByText(text));
    act(() => {
      fireEvent.keyDown(window, { key: "Meta" });
      fireEvent.keyDown(window, { key: "k" });
    });
    expect(cmd).toHaveAttribute("data-pressed");
    expect(k).toHaveAttribute("data-pressed");
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(esc).not.toHaveAttribute("data-pressed");
    // Letting go of ⌘ releases the keys held with it.
    act(() => {
      fireEvent.keyUp(window, { key: "Meta" });
    });
    expect(cmd).not.toHaveAttribute("data-pressed");
    expect(k).not.toHaveAttribute("data-pressed");
  });
});

describe("DropdownMenu", () => {
  it("opens from its trigger, runs an item and closes", async () => {
    const user = userEvent.setup();
    const onRename = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>Options</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Project</DropdownMenuLabel>
          <DropdownMenuItem onSelect={onRename}>
            Rename <DropdownMenuShortcut>⌘R</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await user.click(screen.getByRole("button", { name: "Options" }));
    const menu = await screen.findByRole("menu");
    expect(menu).toHaveTextContent("Project");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveAttribute(
      "data-variant",
      "destructive",
    );
    await user.click(screen.getByRole("menuitem", { name: /Rename/ }));
    expect(onRename).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  });

  it("ticks checkbox and radio items from the keyboard", async () => {
    const user = userEvent.setup();
    function Menu() {
      const [grid, setGrid] = React.useState(false);
      const [sort, setSort] = React.useState("name");
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button>View</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuCheckboxItem
              checked={grid}
              onCheckedChange={setGrid}
              onSelect={(event) => event.preventDefault()}
            >
              Show grid
            </DropdownMenuCheckboxItem>
            <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
              <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="date">Date</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }
    render(<Menu />);
    screen.getByRole("button", { name: "View" }).focus();
    await user.keyboard("{Enter}");
    const grid = await screen.findByRole("menuitemcheckbox", { name: "Show grid" });
    await waitFor(() => expect(grid).toHaveFocus());
    await user.keyboard("{Enter}");
    // preventDefault in onSelect keeps the menu open.
    expect(grid).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitemradio", { name: "Name" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "View" }));
    expect(await screen.findByRole("menuitemradio", { name: "Date" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("opens a submenu with the right arrow", async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>File</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Share</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Copy link</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    screen.getByRole("button", { name: "File" }).focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Share" })).toHaveFocus());
    await user.keyboard("{ArrowRight}");
    expect(await screen.findByRole("menuitem", { name: "Copy link" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Share" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});

describe("ContextMenu", () => {
  it("opens on right-click and closes after choosing", async () => {
    const user = userEvent.setup();
    const onCopy = vi.fn();
    render(
      <ContextMenu>
        <ContextMenuTrigger>Canvas</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={onCopy}>Copy</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await user.pointer({ keys: "[MouseRight]", target: screen.getByText("Canvas") });
    await user.click(await screen.findByRole("menuitem", { name: "Copy" }));
    expect(onCopy).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  });
});

function Palette({ onSelect }: { onSelect: (value: string) => void }) {
  return (
    <Command>
      <CommandInput placeholder="Search" />
      <CommandList>
        <CommandEmpty>No results.</CommandEmpty>
        <CommandGroup heading="Pages">
          <CommandItem onSelect={onSelect}>
            Settings <CommandShortcut>⌘,</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={onSelect} keywords={["billing", "invoices"]}>
            Account
          </CommandItem>
          <CommandItem onSelect={onSelect} disabled>
            Archive
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Actions">
          <CommandItem onSelect={onSelect}>Create project</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

describe("Command", () => {
  it("filters by text and keywords, ignoring shortcuts", async () => {
    const user = userEvent.setup();
    render(<Palette onSelect={() => {}} />);
    const input = screen.getByRole("combobox");
    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(screen.getByRole("option", { name: /Settings/ })).toHaveAttribute(
      "data-value",
      "Settings",
    );
    await user.type(input, "invoice");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Account"]);
    await user.clear(input);
    await user.type(input, "zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No results.")).toBeInTheDocument();
  });

  it("moves with the arrow keys, skips disabled items and runs one with Enter", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Palette onSelect={onSelect} />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    const active = () => document.getElementById(input.getAttribute("aria-activedescendant") ?? "");
    expect(active()).toHaveTextContent("Settings");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(active()).toHaveTextContent("Create project");
    await user.keyboard("{ArrowDown}");
    expect(active()).toHaveTextContent("Settings");
    await user.keyboard("{ArrowUp}{Enter}");
    expect(onSelect).toHaveBeenCalledWith("Create project");
    // Typing moves the highlight to the first match.
    await user.type(input, "acc");
    expect(active()).toHaveTextContent("Account");
  });

  it("toggles the dialog with its shortcut and starts each time with an empty search", async () => {
    const user = userEvent.setup();
    render(
      <CommandDialog shortcut="k">
        <CommandInput placeholder="Search" />
        <CommandList>
          <CommandItem>Settings</CommandItem>
        </CommandList>
      </CommandDialog>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.keyboard("{Meta>}k{/Meta}");
    const dialog = await screen.findByRole("dialog", { name: "Command palette" });
    expect(dialog).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus());
    await user.keyboard("set");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await user.keyboard("{Control>}k{/Control}");
    expect(await screen.findByRole("combobox")).toHaveValue("");
  });
});
