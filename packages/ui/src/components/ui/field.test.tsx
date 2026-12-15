import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field";
import { Input } from "./input";

describe("Field + Input", () => {
  it("labels the input and links its description", () => {
    render(
      <Field>
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldDescription>We'll never share it.</FieldDescription>
      </Field>,
    );
    const input = screen.getByLabelText("Email");
    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAccessibleDescription("We'll never share it.");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("shows the error only while invalid, and links it to the input", async () => {
    function Example() {
      const [invalid, setInvalid] = useState(false);
      return (
        <>
          <Field invalid={invalid}>
            <FieldLabel>Email</FieldLabel>
            <Input />
            <FieldDescription>Work address.</FieldDescription>
            <FieldError>Enter a valid email.</FieldError>
          </Field>
          <button type="button" onClick={() => setInvalid((v) => !v)}>
            toggle
          </button>
        </>
      );
    }
    const user = userEvent.setup();
    render(<Example />);
    const input = screen.getByLabelText("Email");
    expect(screen.queryByText("Enter a valid email.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "toggle" }));
    expect(screen.getByText("Enter a valid email.")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Work address. Enter a valid email.");

    await user.click(screen.getByRole("button", { name: "toggle" }));
    expect(input).not.toHaveAttribute("aria-invalid");
    await waitFor(() => expect(screen.queryByText("Enter a valid email.")).not.toBeInTheDocument());
    expect(input).toHaveAccessibleDescription("Work address.");
  });

  it("puts the error inside a polite live region", () => {
    render(
      <Field invalid>
        <Input aria-label="Name" />
        <FieldError>Required.</FieldError>
      </Field>,
    );
    expect(screen.getByText("Required.").closest("[aria-live]")).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });

  it("hides an empty error even when invalid", () => {
    render(
      <Field invalid>
        <Input aria-label="Name" />
        <FieldError>{""}</FieldError>
      </Field>,
    );
    expect(screen.getByLabelText("Name")).not.toHaveAttribute("aria-describedby");
  });

  it("passes required and disabled to the input and marks the label", () => {
    render(
      <Field required disabled>
        <FieldLabel>Name</FieldLabel>
        <Input />
      </Field>,
    );
    // The asterisk is aria-hidden, so the accessible name stays "Name".
    const input = screen.getByRole("textbox", { name: "Name" });
    expect(input).toBeRequired();
    expect(input).toBeDisabled();
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
  });

  it("lets explicit props on the input win over the field", () => {
    render(
      <Field disabled controlId="custom">
        <FieldLabel>Name</FieldLabel>
        <Input disabled={false} />
      </Field>,
    );
    const input = screen.getByLabelText("Name");
    expect(input).toHaveAttribute("id", "custom");
    expect(input).toBeEnabled();
  });
});

describe("Input", () => {
  it("works on its own and accepts typing", async () => {
    render(<Input aria-label="Search" placeholder="Search…" />);
    const input = screen.getByLabelText("Search");
    await userEvent.type(input, "eira");
    expect(input).toHaveValue("eira");
    expect(input).toHaveAttribute("type", "text");
  });

  it("applies size classes and merges className", () => {
    render(<Input aria-label="Big" size="lg" className="px-6" />);
    const input = screen.getByLabelText("Big");
    expect(input).toHaveClass("h-12", "px-6");
    expect(input).not.toHaveClass("px-4");
  });

  it("pads the text around icons and hides decorative start icons", () => {
    render(
      <Input
        aria-label="Email"
        startIcon={<svg data-testid="start" />}
        endIcon={<button type="button">Clear</button>}
      />,
    );
    const input = screen.getByLabelText("Email");
    expect(input).toHaveClass("pl-9", "pr-9");
    expect(screen.getByTestId("start").parentElement).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument();
  });

  it("forwards refs to the input element, with or without icons", () => {
    const plain = createRef<HTMLInputElement>();
    const withIcon = createRef<HTMLInputElement>();
    render(
      <>
        <Input aria-label="a" ref={plain} />
        <Input aria-label="b" ref={withIcon} startIcon={<svg />} />
      </>,
    );
    expect(plain.current).toBeInstanceOf(HTMLInputElement);
    expect(withIcon.current).toBeInstanceOf(HTMLInputElement);
  });
});
