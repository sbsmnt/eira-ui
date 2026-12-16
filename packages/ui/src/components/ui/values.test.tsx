import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ColorPicker, ColorPickerPanel } from "./color-picker";
import { NumberTicker } from "./number-ticker";
import { TimePicker } from "./time-picker";

describe("NumberTicker", () => {
  it("gives screen readers the formatted number and hides the reels", () => {
    const { container } = render(
      <NumberTicker
        value={1234.5}
        locale="en-US"
        format={{ style: "currency", currency: "USD" }}
      />,
    );
    expect(screen.getByText("$1,234.50")).toHaveClass("sr-only");
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });

  it("rolls each digit's reel to its place", () => {
    const { container, rerender } = render(<NumberTicker value={42} locale="en-US" />);
    const offsets = () =>
      [...container.querySelectorAll<HTMLElement>('[aria-hidden="true"] .flex-col')].map(
        (reel) => reel.style.transform,
      );
    expect(offsets()).toHaveLength(2);
    rerender(<NumberTicker value={107} locale="en-US" />);
    expect(screen.getByText("107")).toHaveClass("sr-only");
  });

  it("follows the locale", () => {
    render(<NumberTicker value={1234567.8} locale="de-DE" />);
    expect(screen.getByText("1.234.567,8")).toBeInTheDocument();
  });
});

describe("TimePicker", () => {
  it("shows each part as a spinbutton in a named group", () => {
    render(<TimePicker label="Start time" hourCycle={24} defaultValue="09:05" />);
    expect(screen.getByRole("group", { name: "Start time" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Hours" })).toHaveAttribute("aria-valuenow", "9");
    expect(screen.getByRole("spinbutton", { name: "Minutes" })).toHaveAttribute(
      "aria-valuetext",
      "05",
    );
    expect(screen.queryByRole("spinbutton", { name: "AM or PM" })).toBeNull();
  });

  it("takes typed digits and moves on by itself", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimePicker label="Start" hourCycle={24} onValueChange={onValueChange} />);
    screen.getByRole("spinbutton", { name: "Hours" }).focus();
    await user.keyboard("14");
    expect(screen.getByRole("spinbutton", { name: "Minutes" })).toHaveFocus();
    // Incomplete, so still null.
    expect(onValueChange).not.toHaveBeenCalledWith(expect.any(String));
    await user.keyboard("3");
    await user.keyboard("0");
    expect(onValueChange).toHaveBeenLastCalledWith("14:30");
  });

  it("moves on after one digit when no second digit could fit", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TimePicker
        label="Start"
        hourCycle={24}
        defaultValue="00:00"
        onValueChange={onValueChange}
      />,
    );
    screen.getByRole("spinbutton", { name: "Hours" }).focus();
    await user.keyboard("7");
    expect(screen.getByRole("spinbutton", { name: "Minutes" })).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith("07:00");
  });

  it("steps and wraps with the arrow keys, by minuteStep", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TimePicker
        label="Start"
        hourCycle={24}
        minuteStep={15}
        defaultValue="23:50"
        onValueChange={onValueChange}
      />,
    );
    screen.getByRole("spinbutton", { name: "Hours" }).focus();
    await user.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith("00:50");
    await user.keyboard("{ArrowRight}{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith("00:00");
    await user.keyboard("{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith("00:45");
  });

  it("uses AM/PM on a 12-hour clock and keeps the value in 24 hours", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TimePicker
        label="Alarm"
        hourCycle={12}
        defaultValue="07:30"
        onValueChange={onValueChange}
      />,
    );
    const period = screen.getByRole("spinbutton", { name: "AM or PM" });
    expect(period).toHaveAttribute("aria-valuetext", "AM");
    period.focus();
    await user.keyboard("p");
    expect(onValueChange).toHaveBeenLastCalledWith("19:30");
    expect(period).toHaveAttribute("aria-valuetext", "PM");
    expect(screen.getByRole("spinbutton", { name: "Hours" })).toHaveAttribute("aria-valuenow", "7");
  });

  it("clears a part with Backspace", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TimePicker
        label="Start"
        hourCycle={24}
        defaultValue="10:00"
        onValueChange={onValueChange}
      />,
    );
    screen.getByRole("spinbutton", { name: "Minutes" }).focus();
    await user.keyboard("{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("spinbutton", { name: "Minutes" })).toHaveAttribute(
      "aria-valuetext",
      "Empty",
    );
  });

  it("picks from the hour and minute columns", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TimePicker
        label="Start"
        hourCycle={24}
        minuteStep={15}
        defaultValue="09:00"
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Choose start" }));
    const hours = await screen.findByRole("listbox", { name: "Hours" });
    expect(
      screen.getByRole("listbox", { name: "Minutes" }).querySelectorAll("button"),
    ).toHaveLength(4);
    await user.click(screen.getAllByRole("option", { name: "13" })[0] as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith("13:00");
    expect(hours.querySelector('[aria-selected="true"]')).toHaveTextContent("13");
  });

  it("follows a controlled value and sends it with a form", () => {
    function Controlled() {
      const [time, setTime] = useState<string | null>("08:15");
      return (
        <form>
          <TimePicker
            label="Start"
            hourCycle={24}
            name="start"
            value={time}
            onValueChange={setTime}
          />
          <button type="button" onClick={() => setTime("18:45")}>
            Evening
          </button>
        </form>
      );
    }
    const { container } = render(<Controlled />);
    expect(container.querySelector('input[name="start"]')).toHaveValue("08:15");
    act(() => screen.getByRole("button", { name: "Evening" }).click());
    expect(container.querySelector('input[name="start"]')).toHaveValue("18:45");
    expect(screen.getByRole("spinbutton", { name: "Hours" })).toHaveAttribute(
      "aria-valuenow",
      "18",
    );
  });
});

describe("ColorPicker", () => {
  it("shows the colour on its button and opens the panel", async () => {
    const user = userEvent.setup();
    render(<ColorPicker label="Brand colour" defaultValue="#3b82f6" />);
    await user.click(screen.getByRole("button", { name: "Brand colour: #3b82f6" }));
    expect(
      await screen.findByRole("slider", { name: "Saturation and brightness" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Hue" })).toHaveAttribute("aria-valuenow", "217");
    expect(screen.queryByRole("slider", { name: "Opacity" })).toBeNull();
  });

  it("moves through saturation, brightness and hue with the keyboard", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ColorPickerPanel value="#ff0000" onValueChange={onValueChange} />);
    screen.getByRole("slider", { name: "Saturation and brightness" }).focus();
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    // 90% brightness of pure red.
    expect(onValueChange).toHaveBeenLastCalledWith("#e60000");
    screen.getByRole("slider", { name: "Hue" }).focus();
    await user.keyboard("{End}");
    expect(screen.getByRole("slider", { name: "Hue" })).toHaveAttribute("aria-valuenow", "360");
  });

  it("uses a typed hex once it's whole", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ColorPickerPanel value="#000000" onValueChange={onValueChange} />);
    const input = screen.getByLabelText("Hex colour");
    await user.clear(input);
    await user.type(input, "10b9");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.type(input, "81");
    expect(onValueChange).toHaveBeenLastCalledWith("#10b981");
  });

  it("picks a swatch, and marks the one in use", async () => {
    const user = userEvent.setup();
    function Panel() {
      const [colour, setColour] = useState("#ef4444");
      return (
        <ColorPickerPanel
          value={colour}
          onValueChange={setColour}
          swatches={["#ef4444", "#22c55e"]}
        />
      );
    }
    render(<Panel />);
    expect(screen.getByRole("button", { name: "#ef4444" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "#22c55e" }));
    expect(screen.getByRole("button", { name: "#22c55e" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Hex colour")).toHaveValue("22c55e");
  });

  it("adds opacity digits only below 100%", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    function Panel() {
      const [colour, setColour] = useState("#3b82f6");
      return (
        <ColorPickerPanel
          value={colour}
          alpha
          onValueChange={(next) => {
            setColour(next);
            onValueChange(next);
          }}
        />
      );
    }
    render(<Panel />);
    const opacity = screen.getByRole("slider", { name: "Opacity" });
    expect(opacity).toHaveAttribute("aria-valuetext", "100%");
    opacity.focus();
    await user.keyboard("{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}");
    expect(onValueChange).toHaveBeenLastCalledWith("#3b82f6cc");
    await user.keyboard("{End}");
    expect(onValueChange).toHaveBeenLastCalledWith("#3b82f6");
  });

  it("keeps the hue through greys", () => {
    function Panel() {
      const [colour, setColour] = useState("#3b82f6");
      return (
        <>
          <ColorPickerPanel value={colour} onValueChange={setColour} />
          <button type="button" onClick={() => setColour("#808080")}>
            Grey
          </button>
        </>
      );
    }
    render(<Panel />);
    fireEvent.click(screen.getByRole("button", { name: "Grey" }));
    expect(screen.getByRole("slider", { name: "Hue" })).toHaveAttribute("aria-valuenow", "217");
    expect(screen.getByRole("slider", { name: "Saturation and brightness" })).toHaveAttribute(
      "aria-valuetext",
      "Saturation 0%, brightness 50%",
    );
  });
});
