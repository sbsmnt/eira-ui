import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Button } from "./button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import { Drawer, DrawerBody, DrawerContent, DrawerTitle, DrawerTrigger } from "./drawer";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

describe("Tooltip", () => {
  it("names its trigger on keyboard focus and hides on Escape", async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider delayDuration={0}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon" aria-label="Bold">
              B
            </Button>
          </TooltipTrigger>
          <TooltipContent shortcut="⌘B">Bold</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    await user.tab();
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("Bold");
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute(
      "aria-describedby",
      tooltip.id,
    );
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  });

  it("works without a provider", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip delayDuration={0}>
        <TooltipTrigger>Help</TooltipTrigger>
        <TooltipContent>More about this</TooltipContent>
      </Tooltip>,
    );
    await user.tab();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("More about this");
  });
});

function RenameDialog({ dismissible }: { dismissible?: boolean }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Rename</Button>
      </DialogTrigger>
      <DialogContent dismissible={dismissible}>
        <DialogTitle>Rename project</DialogTitle>
        <DialogDescription>Pick a short name.</DialogDescription>
        <input aria-label="Name" />
        <DialogClose asChild>
          <Button>Save</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("opens labelled, traps focus, and returns it to the trigger", async () => {
    const user = userEvent.setup();
    render(<RenameDialog />);
    await user.click(screen.getByRole("button", { name: "Rename" }));
    const dialog = await screen.findByRole("dialog", { name: "Rename project" });
    expect(dialog).toHaveAccessibleDescription("Pick a short name.");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Rename" })).toHaveFocus();
  });

  it("closes on Escape", async () => {
    const user = userEvent.setup();
    render(<RenameDialog />);
    await user.click(screen.getByRole("button", { name: "Rename" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("stays open on Escape when not dismissible, but closes from its own buttons", async () => {
    const user = userEvent.setup();
    render(<RenameDialog dismissible={false} />);
    await user.click(screen.getByRole("button", { name: "Rename" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // A click on the backdrop keeps it open and keeps focus inside.
    const focused = document.activeElement;
    const overlay = document.querySelector("[data-slot=dialog-overlay]") as HTMLElement;
    await user.click(overlay);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.activeElement).toBe(focused);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("Drawer", () => {
  it("opens labelled from its side and closes on Escape", async () => {
    const user = userEvent.setup();
    render(
      <Drawer side="right">
        <DrawerTrigger>Filters</DrawerTrigger>
        <DrawerContent aria-describedby={undefined}>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await user.click(screen.getByRole("button", { name: "Filters" }));
    const drawer = await screen.findByRole("dialog", { name: "Filters" });
    expect(drawer).toHaveAttribute("data-side", "right");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Filters" })).toHaveFocus();
  });
});
