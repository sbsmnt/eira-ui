import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Field, FieldLabel } from "@/components/ui/field";
import { isValidPhoneNumber, PhoneInput, type PhoneInputProps } from "@/components/ui/phone-input";

const field = () => screen.getByRole<HTMLInputElement>("textbox");
const picker = () => screen.getByRole("button", { name: /^Country/ });

function Controlled(props: PhoneInputProps) {
  const [value, setValue] = React.useState(props.value ?? "");
  return (
    <>
      <PhoneInput aria-label="Phone" {...props} value={value} onValueChange={setValue} />
      <output>{value}</output>
      <button type="button" onClick={() => setValue("+34612345678")}>
        Fill
      </button>
    </>
  );
}

describe("PhoneInput", () => {
  it("formats for the country and gives an E.164 value", async () => {
    const onValueChange = vi.fn();
    render(<PhoneInput aria-label="Phone" defaultCountry="PT" onValueChange={onValueChange} />);
    await userEvent.type(field(), "912345678");
    expect(field()).toHaveValue("912 345 678");
    expect(onValueChange).toHaveBeenLastCalledWith("+351912345678", {
      country: "PT",
      valid: true,
      text: "912 345 678",
    });
    expect(isValidPhoneNumber("+351912345678")).toBe(true);
  });

  it("says a half-typed number isn't valid", async () => {
    const onValueChange = vi.fn();
    render(<PhoneInput aria-label="Phone" defaultCountry="PT" onValueChange={onValueChange} />);
    await userEvent.type(field(), "9123");
    expect(onValueChange).toHaveBeenLastCalledWith(
      "+3519123",
      expect.objectContaining({ valid: false }),
    );
    await userEvent.clear(field());
    expect(onValueChange).toHaveBeenLastCalledWith("", expect.objectContaining({ valid: false }));
  });

  it("picks the country from a pasted international number, and tidies it on leaving", async () => {
    render(<Controlled defaultCountry="PT" />);
    await userEvent.click(field());
    await userEvent.paste("+44 20 7946 0958");
    expect(picker()).toHaveAccessibleName("Country: United Kingdom, +44");
    expect(screen.getByRole("status")).toHaveTextContent("+442079460958");
    await userEvent.tab();
    expect(field()).toHaveValue("020 7946 0958");
    expect(screen.getByRole("status")).toHaveTextContent("+442079460958");
  });

  it("shows a stored value in its own country", () => {
    render(<PhoneInput aria-label="Phone" defaultCountry="PT" defaultValue="+12025550123" />);
    expect(field()).toHaveValue("(202) 555-0123");
    expect(picker()).toHaveAccessibleName("Country: United States, +1");
  });

  it("follows a value set from outside", async () => {
    render(<Controlled defaultCountry="PT" />);
    await userEvent.click(screen.getByRole("button", { name: "Fill" }));
    expect(field()).toHaveValue("612 34 56 78");
    expect(picker()).toHaveAccessibleName("Country: Spain, +34");
  });

  it("finds a country by name or calling code and keeps the digits", async () => {
    render(<Controlled defaultCountry="PT" countries={["PT", "ES", "BR"]} />);
    await userEvent.type(field(), "612345678");
    await userEvent.click(picker());
    expect(await screen.findAllByRole("option")).toHaveLength(3);
    await userEvent.type(screen.getByPlaceholderText("Search countries…"), "+34");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await userEvent.keyboard("{Enter}");
    expect(picker()).toHaveAccessibleName("Country: Spain, +34");
    expect(field()).toHaveValue("612 34 56 78");
    expect(screen.getByRole("status")).toHaveTextContent("+34612345678");
    await waitFor(() => expect(field()).toHaveFocus());
  });

  it("deletes through the spaces and keeps the cursor in place", async () => {
    render(<PhoneInput aria-label="Phone" defaultCountry="PT" defaultValue="+351912345678" />);
    await userEvent.type(field(), "{Backspace}", {
      initialSelectionStart: 4,
      initialSelectionEnd: 4,
    });
    expect(field()).toHaveValue("913 456 78");
    expect(field().selectionStart).toBe(2);
  });

  it("names countries in another language", () => {
    render(
      <PhoneInput
        aria-label="Telefone"
        defaultCountry="DE"
        locale="pt"
        labels={{ country: "País" }}
      />,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("País: Alemanha, +49");
  });

  it("submits the E.164 value under its name", async () => {
    const { container } = render(
      <form>
        <PhoneInput aria-label="Phone" name="phone" defaultCountry="PT" />
      </form>,
    );
    await userEvent.type(field(), "912345678");
    const form = container.querySelector("form") as HTMLFormElement;
    expect([...new FormData(form)]).toEqual([["phone", "+351912345678"]]);
  });

  it("joins a Field, picker included, and forwards its ref", () => {
    const ref = React.createRef<HTMLInputElement>();
    render(
      <Field disabled>
        <FieldLabel>Mobile</FieldLabel>
        <PhoneInput ref={ref} />
      </Field>,
    );
    expect(screen.getByLabelText("Mobile")).toBe(ref.current);
    expect(ref.current).toBeDisabled();
    expect(picker()).toBeDisabled();
  });
});
