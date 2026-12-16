import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "./checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field";
import { RadioGroup, RadioGroupItem } from "./radio-group";
import { Slider } from "./slider";
import { Switch } from "./switch";
import { Textarea } from "./textarea";

describe("Textarea", () => {
  it("joins a Field: label, description, error and required", () => {
    render(
      <Field invalid required>
        <FieldLabel>Message</FieldLabel>
        <Textarea />
        <FieldDescription>Markdown works.</FieldDescription>
        <FieldError>Write something first.</FieldError>
      </Field>,
    );
    const textarea = screen.getByLabelText(/Message/);
    expect(textarea.tagName).toBe("TEXTAREA");
    expect(textarea).toBeRequired();
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(textarea).toHaveAccessibleDescription("Markdown works. Write something first.");
  });

  it("grows with its text when autoResize is on", async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Note" autoResize />);
    const textarea = screen.getByLabelText("Note");
    Object.defineProperty(textarea, "scrollHeight", { configurable: true, get: () => 120 });
    await user.type(textarea, "a");
    expect(textarea.style.height).toBe("120px");
    expect(textarea).toHaveClass("resize-none");
  });
});

describe("Checkbox", () => {
  it("is labelled by its Field and toggles with click and Space", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Field>
        <div className="flex gap-2">
          <Checkbox onCheckedChange={onCheckedChange} />
          <FieldLabel>Accept terms</FieldLabel>
        </div>
        <FieldDescription>Required to continue.</FieldDescription>
      </Field>,
    );
    const checkbox = screen.getByRole("checkbox", { name: "Accept terms" });
    expect(checkbox).toHaveAccessibleDescription("Required to continue.");
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    await user.keyboard(" ");
    expect(checkbox).not.toBeChecked();
    await user.click(screen.getByText("Accept terms"));
    expect(checkbox).toBeChecked();
    expect(onCheckedChange.mock.calls.map(([value]) => value)).toEqual([true, false, true]);
  });

  it("reports the indeterminate state as mixed", () => {
    render(<Checkbox aria-label="Select all" checked="indeterminate" />);
    expect(screen.getByRole("checkbox", { name: "Select all" })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
  });

  it("takes disabled from its Field", () => {
    render(
      <Field disabled>
        <Checkbox aria-label="Locked" />
      </Field>,
    );
    expect(screen.getByRole("checkbox", { name: "Locked" })).toBeDisabled();
  });
});

describe("RadioGroup", () => {
  function Plans() {
    const [plan, setPlan] = useState("free");
    return (
      <Field>
        <FieldLabel>Plan</FieldLabel>
        <RadioGroup value={plan} onValueChange={setPlan}>
          {["free", "pro", "team"].map((value) => (
            <label key={value} className="flex gap-2">
              <RadioGroupItem value={value} /> {value}
            </label>
          ))}
        </RadioGroup>
        <output>{plan}</output>
      </Field>
    );
  }

  it("is labelled by the FieldLabel and moves with arrow keys", async () => {
    const user = userEvent.setup();
    render(<Plans />);
    expect(screen.getByRole("radiogroup", { name: "Plan" })).toBeInTheDocument();
    const [free, pro] = screen.getAllByRole("radio");
    expect(free).toBeChecked();

    await user.click(screen.getByText("pro"));
    expect(pro).toBeChecked();
    expect(screen.getByRole("status")).toHaveTextContent("pro");

    // Arrow keys move focus (Radix does it on the next tick); Space chooses. In a browser
    // the held arrow key also chooses, but user-event releases it before focus moves.
    pro?.focus();
    await user.keyboard("{ArrowDown}");
    const team = screen.getAllByRole("radio")[2];
    await waitFor(() => expect(team).toHaveFocus());
    await user.keyboard(" ");
    expect(screen.getByRole("status")).toHaveTextContent("team");
  });
});

describe("Switch", () => {
  it("joins a Field and toggles", async () => {
    const user = userEvent.setup();
    render(
      <Field>
        <FieldLabel>Notifications</FieldLabel>
        <Switch defaultChecked />
      </Field>,
    );
    const toggle = screen.getByRole("switch", { name: "Notifications" });
    expect(toggle).toBeChecked();
    await user.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(toggle).toHaveAttribute("data-state", "unchecked");
  });
});

describe("Slider", () => {
  it("is labelled by its Field and steps with the arrow keys", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Field>
        <FieldLabel>Volume</FieldLabel>
        <Slider
          defaultValue={[40]}
          step={5}
          formatValue={(v) => `${v}%`}
          onValueChange={onValueChange}
          showValue
        />
        <FieldDescription>Applies to every device.</FieldDescription>
      </Field>,
    );
    const thumb = screen.getByRole("slider", { name: "Volume" });
    expect(thumb).toHaveAttribute("aria-valuenow", "40");
    expect(thumb).toHaveAttribute("aria-valuetext", "40%");
    expect(thumb).toHaveAccessibleDescription("Applies to every device.");

    thumb.focus();
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith([45]);
    expect(thumb).toHaveAttribute("aria-valuetext", "45%");
    expect(screen.getByText("45%")).toBeInTheDocument();
  });

  it("renders one named thumb per value for a range", () => {
    render(<Slider defaultValue={[20, 80]} thumbLabels={["Minimum", "Maximum"]} />);
    expect(screen.getByRole("slider", { name: "Minimum" })).toHaveAttribute("aria-valuenow", "20");
    expect(screen.getByRole("slider", { name: "Maximum" })).toHaveAttribute("aria-valuenow", "80");
  });

  it("follows a controlled value", () => {
    const { rerender } = render(<Slider aria-label="Zoom" value={[10]} />);
    rerender(<Slider aria-label="Zoom" value={[60]} />);
    expect(screen.getByRole("slider", { name: "Zoom" })).toHaveAttribute("aria-valuenow", "60");
  });
});
