import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Calendar, type DateRange } from "./calendar";
import { DatePicker, DateRangePicker, rangePresets } from "./date-picker";
import { Field, FieldLabel } from "./field";
import { OTPInput } from "./otp-input";
import { Spinner } from "./spinner";

const day = (name: string) => screen.getByRole("button", { name });

describe("Spinner", () => {
  it("announces its label once", () => {
    render(<Spinner label="Saving" variant="dots" />);
    expect(screen.getByRole("status")).toHaveTextContent("Saving");
  });
});

describe("OTPInput", () => {
  it("fills boxes as you type, drops other characters and reports the full code", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(
      <Field>
        <FieldLabel>Code</FieldLabel>
        <OTPInput length={4} groups={[2, 2]} onComplete={onComplete} />
      </Field>,
    );
    const input = screen.getByLabelText("Code");
    expect(input).toHaveAttribute("autocomplete", "one-time-code");
    expect(input).toHaveAttribute("inputmode", "numeric");
    await user.type(input, "1a2");
    expect(input).toHaveValue("12");
    const slots = document.querySelectorAll("[data-slot=otp-slot]");
    expect(slots).toHaveLength(4);
    expect(slots[0]).toHaveTextContent("1");
    expect(slots[2]).toHaveAttribute("data-active");
    await user.keyboard("{Backspace}");
    expect(input).toHaveValue("1");
    await user.keyboard("234");
    expect(onComplete).toHaveBeenCalledWith("1234");
  });

  it("takes a pasted code with separators", () => {
    const onValueChange = vi.fn();
    render(<OTPInput aria-label="Code" onValueChange={onValueChange} />);
    fireEvent.change(screen.getByLabelText("Code"), { target: { value: "123-456" } });
    expect(onValueChange).toHaveBeenCalledWith("123456");
  });

  it("hides characters when masked", async () => {
    const user = userEvent.setup();
    render(<OTPInput aria-label="PIN" length={4} mask />);
    await user.type(screen.getByLabelText("PIN"), "42");
    expect(screen.getByLabelText("PIN")).toHaveAttribute("type", "password");
    expect(document.querySelector("[data-slot=otp-slot]")).toHaveTextContent("•");
  });
});

describe("Calendar", () => {
  it("shows the month, picks a day and moves between months", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Calendar defaultMonth={new Date(2026, 11, 1)} onSelect={onSelect} />);
    expect(screen.getByText("December 2026")).toBeInTheDocument();
    // en-US weeks start on Sunday.
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Sunday");
    await user.click(day("Wednesday, December 16, 2026"));
    expect(onSelect).toHaveBeenCalledWith(new Date(2026, 11, 16));
    expect(day("Wednesday, December 16, 2026").closest("[role=gridcell]")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(await screen.findByText("January 2027")).toBeInTheDocument();
  });

  it("moves focus with the keyboard, across months", async () => {
    const user = userEvent.setup();
    render(<Calendar defaultSelected={new Date(2026, 0, 30)} />);
    const start = day("Friday, January 30, 2026");
    expect(start).toHaveAttribute("tabindex", "0");
    start.focus();
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(day("Friday, February 6, 2026")).toHaveFocus());
    await user.keyboard("{ArrowLeft}{Home}");
    expect(day("Sunday, February 1, 2026")).toHaveFocus();
    await user.keyboard("{PageDown}");
    await waitFor(() => expect(day("Sunday, March 1, 2026")).toHaveFocus());
    await user.keyboard("{Enter}");
    expect(day("Sunday, March 1, 2026").closest("[role=gridcell]")).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("follows the locale's names and first weekday", () => {
    render(<Calendar locale="de-DE" defaultMonth={new Date(2026, 4, 1)} />);
    expect(screen.getByText("Mai 2026")).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Montag");
  });

  it("blocks days outside min and max, and custom disabled days", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Calendar
        defaultMonth={new Date(2026, 11, 1)}
        minDate={new Date(2026, 11, 10)}
        maxDate={new Date(2026, 11, 20)}
        disabled={(date) => date.getDay() === 0}
        onSelect={onSelect}
      />,
    );
    expect(day("Wednesday, December 9, 2026")).toHaveAttribute("aria-disabled", "true");
    expect(day("Sunday, December 13, 2026")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Previous month" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled();
    await user.click(day("Wednesday, December 9, 2026"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("picks a range in either order", async () => {
    const user = userEvent.setup();
    function Range() {
      const [range, setRange] = React.useState<DateRange>({});
      return (
        <>
          <Calendar
            mode="range"
            defaultMonth={new Date(2026, 11, 1)}
            selected={range}
            onSelect={setRange}
          />
          <output>
            {range.from?.getDate() ?? "-"}:{range.to?.getDate() ?? "-"}
          </output>
        </>
      );
    }
    render(<Range />);
    await user.click(day("Saturday, December 12, 2026"));
    expect(screen.getByRole("status")).toHaveTextContent("12:-");
    await user.click(day("Tuesday, December 8, 2026"));
    expect(screen.getByRole("status")).toHaveTextContent("8:12");
    const selected = document.querySelectorAll("[role=gridcell][aria-selected=true]");
    expect(selected).toHaveLength(5);
    await user.click(day("Monday, December 21, 2026"));
    expect(screen.getByRole("status")).toHaveTextContent("21:-");
  });
});

describe("DatePicker", () => {
  it("opens a calendar, shows the chosen date and submits it", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Field>
        <FieldLabel>Due date</FieldLabel>
        <DatePicker name="due" clearable calendarProps={{ defaultMonth: new Date(2026, 11, 1) }} />
      </Field>,
    );
    const trigger = screen.getByRole("button", { name: "Due date" });
    expect(trigger).toHaveTextContent("Pick a date");
    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: "Friday, December 25, 2026" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(trigger).toHaveTextContent("Dec 25, 2026");
    expect(container.querySelector("input[name=due]")).toHaveValue("2026-12-25");
    await user.click(screen.getByRole("button", { name: "Clear date" }));
    expect(trigger).toHaveTextContent("Pick a date");
    expect(trigger).toHaveFocus();
  });

  it("closes the range picker once both ends are chosen", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        aria-label="Stay"
        onValueChange={onValueChange}
        calendarProps={{ defaultMonth: new Date(2026, 11, 1) }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Stay" }));
    await user.click(await screen.findByRole("button", { name: "Monday, December 14, 2026" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Friday, December 18, 2026" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Stay" })).toHaveTextContent(/Dec 14\s*–\s*18, 2026/);
    expect(onValueChange).toHaveBeenLastCalledWith({
      from: new Date(2026, 11, 14),
      to: new Date(2026, 11, 18),
    });
  });
});

describe("Calendar with several months", () => {
  it("shows them side by side and moves only when focus leaves them", async () => {
    render(<Calendar months={2} defaultSelected={new Date(2026, 10, 30)} />);
    expect(screen.getAllByRole("grid")).toHaveLength(2);
    expect(screen.getByText("November 2026")).toBeInTheDocument();
    expect(screen.getByText("December 2026")).toBeInTheDocument();
    React.act(() => day("Monday, November 30, 2026").focus());
    await userEvent.keyboard("{ArrowRight}");
    expect(day("Tuesday, December 1, 2026")).toHaveFocus();
    expect(screen.getByText("November 2026")).toBeInTheDocument();
    await userEvent.keyboard("{PageDown}");
    expect(day("Friday, January 1, 2027")).toHaveFocus();
    expect(screen.getByText("January 2027")).toBeInTheDocument();
  });

  it("picks a range across two months", async () => {
    const onSelect = vi.fn();
    render(
      <Calendar mode="range" months={2} defaultMonth={new Date(2026, 10, 1)} onSelect={onSelect} />,
    );
    await userEvent.click(day("Friday, November 27, 2026"));
    await userEvent.click(day("Wednesday, December 2, 2026"));
    expect(onSelect).toHaveBeenLastCalledWith({
      from: new Date(2026, 10, 27),
      to: new Date(2026, 11, 2),
    });
    expect(screen.getByText("November 2026")).toBeInTheDocument();
  });

  it("ends on maxDate's month", () => {
    render(
      <Calendar months={2} defaultMonth={new Date(2026, 11, 1)} maxDate={new Date(2026, 11, 18)} />,
    );
    expect(screen.getByText("November 2026")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled();
  });
});

describe("DateRangePicker presets", () => {
  const today = new Date(2026, 2, 1);
  const rangeOf = (label: string) => {
    const range = rangePresets.find((preset) => preset.label === label)?.range;
    return typeof range === "function" ? range(today) : range;
  };

  it("works ranges out from today, across month ends", () => {
    expect(rangeOf("Yesterday")).toEqual({
      from: new Date(2026, 1, 28),
      to: new Date(2026, 1, 28),
    });
    expect(rangeOf("Last 7 days")).toEqual({ from: new Date(2026, 1, 23), to: today });
    expect(rangeOf("Last month")).toEqual({
      from: new Date(2026, 1, 1),
      to: new Date(2026, 1, 28),
    });
  });

  it("picks one in a click, trimmed to the limits, and marks it", async () => {
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        aria-label="Period"
        onValueChange={onValueChange}
        calendarProps={{ minDate: new Date(2026, 0, 10), maxDate: new Date(2026, 11, 31) }}
        presets={[
          { label: "Q1", range: { from: new Date(2026, 0, 1), to: new Date(2026, 2, 31) } },
          { label: "2020", range: { from: new Date(2020, 0, 1), to: new Date(2020, 11, 31) } },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Period" }));
    expect(day("2020")).toBeDisabled();
    await userEvent.click(day("Q1"));
    expect(onValueChange).toHaveBeenCalledWith({
      from: new Date(2026, 0, 10),
      to: new Date(2026, 2, 31),
    });
    const trigger = screen.getByRole("button", { name: "Period" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    expect(await screen.findByRole("button", { name: "Q1", pressed: true })).toBeInTheDocument();
  });
});
