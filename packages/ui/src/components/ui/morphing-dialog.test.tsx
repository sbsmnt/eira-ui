import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { describe, expect, it, vi } from "vitest";
import {
  MorphingDialog,
  MorphingDialogBody,
  MorphingDialogClose,
  MorphingDialogContent,
  MorphingDialogImage,
  MorphingDialogSubtitle,
  MorphingDialogTitle,
  MorphingDialogTrigger,
} from "./morphing-dialog";

// jsdom has no layout, so a shared-layout exit never settles there. Reduced motion takes the
// fade path, which leaves the dialog behaviour (focus, Escape, naming) to test on its own.
function Example(props: React.ComponentProps<typeof MorphingDialog>) {
  return (
    <MotionConfig reducedMotion="always">
      <Dialog {...props} />
    </MotionConfig>
  );
}

function Dialog(props: React.ComponentProps<typeof MorphingDialog>) {
  return (
    <MorphingDialog {...props}>
      <MorphingDialogTrigger>
        <MorphingDialogImage src="data:," alt="" />
        <MorphingDialogTitle>Sintra</MorphingDialogTitle>
        <MorphingDialogSubtitle>Palaces in the hills</MorphingDialogSubtitle>
      </MorphingDialogTrigger>
      <MorphingDialogContent>
        <MorphingDialogImage src="data:," alt="" />
        <MorphingDialogTitle>Sintra</MorphingDialogTitle>
        <MorphingDialogSubtitle>Palaces in the hills</MorphingDialogSubtitle>
        <MorphingDialogBody>
          <p>Half an hour from Lisbon by train.</p>
          <button type="button">Plan a visit</button>
        </MorphingDialogBody>
        <MorphingDialogClose />
      </MorphingDialogContent>
    </MorphingDialog>
  );
}

describe("MorphingDialog", () => {
  it("opens from the card as a dialog named by its title", async () => {
    const user = userEvent.setup();
    render(<Example />);
    expect(screen.queryByRole("dialog")).toBeNull();
    const card = screen.getByRole("button", { name: /Sintra/ });
    expect(card).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(card);
    const dialog = await screen.findByRole("dialog", { name: "Sintra" });
    expect(dialog).toHaveAccessibleDescription("Palaces in the hills");
    expect(screen.getByText("Half an hour from Lisbon by train.")).toBeInTheDocument();
  });

  it("closes with the × button and returns focus to the card", async () => {
    const user = userEvent.setup();
    render(<Example />);
    const card = screen.getByRole("button", { name: /Sintra/ });
    await user.click(card);
    await user.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(card).toHaveFocus());
  });

  it("closes with Escape", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: /Sintra/ }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("keeps focus inside while open", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(screen.getByRole("button", { name: /Sintra/ }));
    const dialog = await screen.findByRole("dialog");
    for (let i = 0; i < 4; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it("can be controlled", async () => {
    const { rerender } = render(<Example open={false} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Example open />);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the card's title out of the dialog's name while closed", () => {
    render(<Example />);
    // Outside the dialog the title is plain text, not a Radix title (which would warn).
    expect(screen.getByText("Sintra").tagName).toBe("DIV");
    expect(screen.getByText("Sintra")).not.toHaveAttribute("id");
  });
});

describe("MorphingDialog with motion", () => {
  it("pairs the card's parts with the dialog's for the morph", async () => {
    const user = userEvent.setup();
    render(<Dialog />);
    await user.click(screen.getByRole("button", { name: /Sintra/ }));
    expect(await screen.findByRole("dialog", { name: "Sintra" })).toBeInTheDocument();
    // Both copies of the title exist while the dialog is open: the card's and the dialog's.
    expect(screen.getAllByText("Sintra")).toHaveLength(2);
  });
});
