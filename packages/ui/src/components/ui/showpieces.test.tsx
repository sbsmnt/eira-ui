import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Compare } from "./compare";
import { Marquee } from "./marquee";
import { Tour } from "./tour";

describe("Marquee", () => {
  it("names the region and hides the repeats from screen readers and the keyboard", () => {
    render(
      <Marquee label="Teams using Eira">
        <a href="/northwind">Northwind</a>
        <a href="/lumen">Lumen</a>
      </Marquee>,
    );
    const region = screen.getByRole("region", { name: "Teams using Eira" });
    expect(screen.getAllByRole("link")).toHaveLength(2);
    const copies = region.querySelectorAll("[inert]");
    expect(copies.length).toBeGreaterThan(0);
    for (const copy of copies) expect(copy).toHaveAttribute("aria-hidden", "true");
  });

  it("pauses while hovered or focused inside, and when told to", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <>
        <Marquee label="Quotes">
          <a href="/a">A</a>
        </Marquee>
        <button type="button">Elsewhere</button>
      </>,
    );
    const region = screen.getByRole("region", { name: "Quotes" });
    expect(region).toHaveAttribute("data-state", "running");
    fireEvent.pointerEnter(region);
    expect(region).toHaveAttribute("data-state", "paused");
    fireEvent.pointerLeave(region);
    expect(region).toHaveAttribute("data-state", "running");
    await user.tab();
    expect(region).toHaveAttribute("data-state", "paused");
    // jsdom ignores inert, so Tab would reach the hidden copies; move focus out directly.
    act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());
    expect(region).toHaveAttribute("data-state", "running");
    rerender(
      <>
        <Marquee label="Quotes" paused>
          <a href="/a">A</a>
        </Marquee>
        <button type="button">Elsewhere</button>
      </>,
    );
    expect(region).toHaveAttribute("data-state", "paused");
  });

  it("stands still with a single copy under reduced motion", () => {
    render(
      <MotionConfig reducedMotion="always">
        <Marquee label="Logos">
          <span>One</span>
        </Marquee>
      </MotionConfig>,
    );
    const region = screen.getByRole("region", { name: "Logos" });
    expect(region).toHaveAttribute("data-state", "static");
    expect(screen.getAllByText("One")).toHaveLength(1);
  });
});

describe("Compare", () => {
  const renderCompare = (props: Partial<React.ComponentProps<typeof Compare>> = {}) =>
    render(<Compare label="Photo edit" before={<p>Old</p>} after={<p>New</p>} {...props} />);

  it("is a slider that starts in the middle", () => {
    renderCompare();
    const slider = screen.getByRole("slider", { name: "Photo edit" });
    expect(slider).toHaveAttribute("aria-valuenow", "50");
    expect(slider).toHaveAttribute("aria-valuetext", "50% before");
    expect(screen.getByText("Old")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
  });

  it("moves with the arrow keys, Shift, Home and End", () => {
    const onValueChange = vi.fn();
    renderCompare({ onValueChange });
    const slider = screen.getByRole("slider");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenLastCalledWith(51);
    fireEvent.keyDown(slider, { key: "ArrowLeft", shiftKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith(41);
    fireEvent.keyDown(slider, { key: "End" });
    expect(onValueChange).toHaveBeenLastCalledWith(100);
    fireEvent.keyDown(slider, { key: "Home" });
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("follows a controlled value, and swaps keys when vertical", () => {
    function Controlled() {
      const [value, setValue] = useState(20);
      return (
        <Compare
          label="Layout"
          orientation="vertical"
          value={value}
          onValueChange={setValue}
          before={<p>A</p>}
          after={<p>B</p>}
        />
      );
    }
    render(
      <MotionConfig reducedMotion="always">
        <Controlled />
      </MotionConfig>,
    );
    const slider = screen.getByRole("slider", { name: "Layout" });
    expect(slider).toHaveAttribute("aria-orientation", "vertical");
    // Down moves the line down, showing more of `before`.
    fireEvent.keyDown(slider, { key: "ArrowDown" });
    expect(slider).toHaveAttribute("aria-valuenow", "21");
  });

  it("hides a corner label when passed null", () => {
    renderCompare({ afterLabel: null });
    expect(screen.getByText("Before")).toBeInTheDocument();
    expect(screen.queryByText("After")).not.toBeInTheDocument();
  });
});

describe("Tour", () => {
  function Page({ onFinish }: { onFinish?: () => void }) {
    const [open, setOpen] = useState(false);
    const invite = useRef<HTMLButtonElement>(null);
    return (
      <>
        <input id="search" aria-label="Search" />
        <button type="button" ref={invite}>
          Invite
        </button>
        <button type="button" onClick={() => setOpen(true)}>
          Take the tour
        </button>
        <Tour
          open={open}
          onOpenChange={setOpen}
          onFinish={onFinish}
          steps={[
            { target: "#search", title: "Find anything", description: "Search files." },
            { target: invite, title: "Bring your team" },
            { title: "You're set" },
          ]}
        />
      </>
    );
  }

  it("opens on the first step with focus on Next", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(screen.getByRole("button", { name: "Take the tour" }));
    const dialog = screen.getByRole("dialog", { name: "Find anything" });
    expect(dialog).toHaveTextContent("Step 1 of 3");
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  });

  it("goes forward and back, with buttons and arrow keys, then finishes", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Page onFinish={onFinish} />);
    await user.click(screen.getByRole("button", { name: "Take the tour" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Bring your team")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveTextContent("Step 2 of 3");
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("dialog")).toHaveTextContent("Step 1 of 3");
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(screen.getByRole("dialog")).toHaveTextContent("Step 3 of 3");
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onFinish).toHaveBeenCalledOnce();
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Take the tour" })).toHaveFocus(),
    );
  });

  it("closes with Escape without finishing, and starts over next time", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Page onFinish={onFinish} />);
    await user.click(screen.getByRole("button", { name: "Take the tour" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.keyboard("{Escape}");
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Take the tour" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Step 1 of 3");
  });
});
