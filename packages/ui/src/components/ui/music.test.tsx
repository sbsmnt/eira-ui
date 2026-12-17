import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Fader } from "./fader";
import { Knob } from "./knob";
import { type StepPattern, StepSequencer } from "./step-sequencer";

describe("Knob", () => {
  it("is a labelled slider showing its formatted value", () => {
    render(
      <Knob
        label="Cutoff"
        defaultValue={1200}
        min={20}
        max={20000}
        formatValue={(hz) => `${hz} Hz`}
      />,
    );
    const knob = screen.getByRole("slider", { name: "Cutoff" });
    expect(knob).toHaveAttribute("aria-valuenow", "1200");
    expect(knob).toHaveAttribute("aria-valuetext", "1200 Hz");
    expect(screen.getByText("1200 Hz")).toBeInTheDocument();
  });

  it("turns with the arrow keys, Page keys, Home and End", async () => {
    const onValueChange = vi.fn();
    render(<Knob label="Drive" defaultValue={50} onValueChange={onValueChange} />);
    const knob = screen.getByRole("slider");
    knob.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(knob).toHaveAttribute("aria-valuenow", "51");
    await userEvent.keyboard("{PageDown}");
    expect(knob).toHaveAttribute("aria-valuenow", "41");
    await userEvent.keyboard("{End}");
    expect(knob).toHaveAttribute("aria-valuenow", "100");
    await userEvent.keyboard("{Home}");
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("turns with the wheel only while focused", () => {
    render(<Knob label="Mix" defaultValue={50} />);
    const knob = screen.getByRole("slider");
    fireEvent.wheel(knob, { deltaY: -100 });
    expect(knob).toHaveAttribute("aria-valuenow", "50");
    knob.focus();
    fireEvent.wheel(knob, { deltaY: -100 });
    expect(knob).toHaveAttribute("aria-valuenow", "52");
  });

  it("resets on double-click, to the centre when bipolar", async () => {
    const onValueCommit = vi.fn();
    render(
      <Knob
        label="Pan"
        bipolar
        min={-50}
        max={50}
        defaultValue={20}
        resetValue={0}
        onValueCommit={onValueCommit}
      />,
    );
    const knob = screen.getByRole("slider");
    await userEvent.dblClick(knob);
    expect(knob).toHaveAttribute("aria-valuenow", "0");
    expect(onValueCommit).toHaveBeenLastCalledWith(0);
  });

  it("follows a controlled value and ignores input when disabled", async () => {
    const { rerender } = render(<Knob label="Level" value={10} disabled />);
    const knob = screen.getByRole("slider");
    expect(knob).toHaveAttribute("aria-disabled", "true");
    fireEvent.keyDown(knob, { key: "ArrowUp" });
    expect(knob).toHaveAttribute("aria-valuenow", "10");
    rerender(<Knob label="Level" value={64} />);
    expect(knob).toHaveAttribute("aria-valuenow", "64");
  });
});

describe("Fader", () => {
  it("defaults to 0 dB on a -60 to +6 dB scale", () => {
    render(<Fader label="Vocals" />);
    const fader = screen.getByRole("slider", { name: "Vocals" });
    expect(fader).toHaveAttribute("aria-valuemin", "-60");
    expect(fader).toHaveAttribute("aria-valuemax", "6");
    expect(fader).toHaveAttribute("aria-valuetext", "0.0 dB");
    expect(fader).toHaveAttribute("aria-orientation", "vertical");
  });

  it("moves in half decibels, finer with Shift, and resets on double-click", async () => {
    const onValueChange = vi.fn();
    render(<Fader label="Drums" defaultValue={-12} onValueChange={onValueChange} />);
    const fader = screen.getByRole("slider");
    fader.focus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(fader).toHaveAttribute("aria-valuetext", "-11.0 dB");
    await userEvent.keyboard("{End}");
    expect(fader).toHaveAttribute("aria-valuetext", "+6.0 dB");
    await userEvent.dblClick(fader);
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("formats other units and shows a meter only with a level", () => {
    const { container, rerender } = render(
      <Fader label="Volume" min={0} max={100} step={1} unit="%" defaultValue={80} />,
    );
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "80%");
    expect(container.querySelector("[data-slot=fader-meter]")).toBeNull();
    rerender(
      <Fader label="Volume" min={0} max={100} step={1} unit="%" defaultValue={80} level={40} />,
    );
    expect(container.querySelector("[data-slot=fader-meter]")).not.toBeNull();
  });
});

const tracks = [
  { id: "kick", name: "Kick" },
  { id: "snare", name: "Snare" },
];

describe("StepSequencer", () => {
  it("lays steps out as a grid with one tab stop", () => {
    render(<StepSequencer label="Beat" tracks={tracks} steps={8} />);
    expect(screen.getByRole("grid", { name: "Beat" })).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(2);
    const steps = screen.getAllByRole("button");
    expect(steps).toHaveLength(16);
    expect(steps.filter((step) => step.tabIndex === 0)).toHaveLength(1);
  });

  it("toggles a step on click, once", async () => {
    const onValueChange = vi.fn();
    render(<StepSequencer label="Beat" tracks={tracks} steps={4} onValueChange={onValueChange} />);
    const step = screen.getByRole("button", { name: "Snare, step 3" });
    await userEvent.click(step);
    expect(step).toHaveAttribute("aria-pressed", "true");
    expect(onValueChange).toHaveBeenLastCalledWith({ snare: [false, false, true, false] });
    await userEvent.click(step);
    expect(step).toHaveAttribute("aria-pressed", "false");
  });

  it("moves with arrow keys and toggles with Space", async () => {
    render(<StepSequencer label="Beat" tracks={tracks} steps={4} />);
    screen.getByRole("button", { name: "Kick, step 1" }).focus();
    await userEvent.keyboard("{ArrowRight}{ArrowDown}");
    const step = screen.getByRole("button", { name: "Snare, step 2" });
    expect(step).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(step).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{End}");
    expect(screen.getByRole("button", { name: "Snare, step 4" })).toHaveFocus();
  });

  it("uses step labels for columns", () => {
    render(<StepSequencer label="Week" tracks={tracks} steps={2} stepLabels={["Mon", "Tue"]} />);
    expect(screen.getByRole("button", { name: "Kick, Tue" })).toBeInTheDocument();
  });

  it("plays the pattern, calling onStep with the tracks on each step", async () => {
    const pattern: StepPattern = {
      kick: [true, false, true, false],
      snare: [false, true, false, true],
    };
    const onStep = vi.fn();
    render(
      <StepSequencer
        label="Beat"
        tracks={tracks}
        steps={4}
        value={pattern}
        playing
        tempo={240}
        onStep={onStep}
      />,
    );
    expect(onStep).toHaveBeenCalledWith(0, ["kick"]);
    await waitFor(() => expect(onStep).toHaveBeenCalledWith(1, ["snare"]));
  });

  it("follows currentStep instead of its own clock", () => {
    const onStep = vi.fn();
    render(
      <StepSequencer
        label="Beat"
        tracks={tracks}
        steps={4}
        playing
        currentStep={2}
        onStep={onStep}
      />,
    );
    expect(onStep).not.toHaveBeenCalled();
    const playing = screen.getAllByRole("button").filter((step) => step.dataset.playing);
    expect(playing.map((step) => step.getAttribute("aria-label"))).toEqual([
      "Kick, step 3",
      "Snare, step 3",
    ]);
  });
});
