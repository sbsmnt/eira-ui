import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Dock, DockItem } from "./dock";
import { HoldButton } from "./hold-button";
import { Lightbox } from "./lightbox";

describe("HoldButton", () => {
  afterEach(() => vi.useRealTimers());

  it("says it needs holding", () => {
    render(<HoldButton onComplete={() => {}}>Hold to delete</HoldButton>);
    expect(
      screen.getByRole("button", {
        name: "Hold to delete",
        description: "press and hold to confirm",
      }),
    ).toBeInTheDocument();
  });

  it("completes only when held for the whole duration", async () => {
    const onComplete = vi.fn();
    render(
      <HoldButton onComplete={onComplete} holdDuration={300}>
        Hold
      </HoldButton>,
    );
    const button = screen.getByRole("button");
    // Let go early: nothing happens.
    fireEvent.pointerDown(button, { button: 0, pointerId: 1 });
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    fireEvent.pointerUp(button, { pointerId: 1 });
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
    expect(onComplete).not.toHaveBeenCalled();
    expect(button).toHaveAttribute("data-state", "idle");
    // Hold all the way.
    fireEvent.pointerDown(button, { button: 0, pointerId: 1 });
    expect(button).toHaveAttribute("data-state", "holding");
    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce());
    expect(button).toHaveAttribute("data-state", "done");
    expect(button).toHaveTextContent("Done");
  });

  it("works by holding Space, and a click alone does nothing", async () => {
    const onComplete = vi.fn();
    render(
      <HoldButton onComplete={onComplete} holdDuration={200} doneLabel="Deleted">
        Hold
      </HoldButton>,
    );
    const button = screen.getByRole("button");
    fireEvent.click(button);
    expect(onComplete).not.toHaveBeenCalled();
    act(() => button.focus());
    fireEvent.keyDown(button, { key: " " });
    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce());
    expect(button).toHaveTextContent("Deleted");
  });

  it("resets after a moment, and ignores input while disabled", async () => {
    const onComplete = vi.fn();
    const { rerender } = render(
      <HoldButton onComplete={onComplete} holdDuration={100} resetAfter={200}>
        Hold
      </HoldButton>,
    );
    const button = screen.getByRole("button");
    fireEvent.keyDown(button, { key: "Enter" });
    await waitFor(() => expect(button).toHaveAttribute("data-state", "done"));
    await waitFor(() => expect(button).toHaveAttribute("data-state", "idle"));
    rerender(
      <HoldButton onComplete={onComplete} holdDuration={100} disabled>
        Hold
      </HoldButton>,
    );
    fireEvent.keyDown(button, { key: "Enter" });
    expect(button).toHaveAttribute("data-state", "idle");
  });
});

describe("Dock", () => {
  function Apps({ onMail }: { onMail?: () => void }) {
    return (
      <Dock label="Apps">
        <DockItem label="Mail" onClick={onMail} active>
          <svg />
        </DockItem>
        <DockItem label="Calendar">
          <svg />
        </DockItem>
        <DockItem label="Notes" disabled>
          <svg />
        </DockItem>
        <DockItem label="Docs" href="/docs">
          <svg />
        </DockItem>
      </Dock>
    );
  }

  it("is a named toolbar of buttons and links, with the active one marked", async () => {
    const user = userEvent.setup();
    const onMail = vi.fn();
    render(<Apps onMail={onMail} />);
    expect(screen.getByRole("toolbar", { name: "Apps" })).toBeInTheDocument();
    const mail = screen.getByRole("button", { name: "Mail" });
    expect(mail).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/docs");
    expect(screen.getByRole("button", { name: "Notes" })).toHaveAttribute("aria-disabled", "true");
    await user.click(mail);
    expect(onMail).toHaveBeenCalledOnce();
  });

  it("takes one Tab stop and moves with the arrow keys, skipping disabled items", async () => {
    const user = userEvent.setup();
    render(<Apps />);
    await user.tab();
    expect(screen.getByRole("button", { name: "Mail" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "Calendar" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("link", { name: "Docs" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "Mail" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("link", { name: "Docs" })).toHaveFocus();
    // Only the last focused item is in the Tab order.
    const tabbable = [...document.querySelectorAll('[data-slot="dock-item"][tabindex="0"]')];
    expect(tabbable).toHaveLength(1);
  });

  it("shows an item's label while it's focused", async () => {
    const user = userEvent.setup();
    render(<Apps />);
    await user.tab();
    expect(screen.getByText("Mail", { selector: "span" })).toBeInTheDocument();
  });
});

describe("Lightbox", () => {
  const images = [
    { src: "/a.svg", alt: "Dunes at dawn", caption: "First light" },
    { src: "/b.svg", alt: "Harbour at dusk" },
    { src: "/c.svg", alt: "Pine forest" },
  ];

  it("lists thumbnails as buttons that open a dialog on the picked photo", async () => {
    const user = userEvent.setup();
    render(<Lightbox label="Trip photos" images={images} />);
    expect(screen.getByRole("list", { name: "Trip photos" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dunes at dawn" }));
    const dialog = screen.getByRole("dialog", { name: "Trip photos" });
    expect(dialog).toHaveTextContent("Photo 1 of 3");
    expect(dialog).toHaveTextContent("First light");
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Previous photo" })).toBeDisabled();
  });

  it("steps through photos with the arrow keys and buttons", async () => {
    const user = userEvent.setup();
    render(<Lightbox label="Trip photos" images={images} />);
    await user.click(screen.getByRole("button", { name: "Harbour at dusk" }));
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("dialog")).toHaveTextContent("Photo 3 of 3");
    expect(screen.getByRole("button", { name: "Next photo" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Photo 2 of 3");
  });

  it("closes with Escape and returns focus to the thumbnail of the last photo", async () => {
    const user = userEvent.setup();
    render(<Lightbox label="Trip photos" images={images} />);
    await user.click(screen.getByRole("button", { name: "Dunes at dawn" }));
    await user.keyboard("{ArrowRight}{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Harbour at dusk" })).toHaveFocus(),
    );
  });
});
