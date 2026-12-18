import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { CurrencyInput, type CurrencyInputProps } from "@/components/ui/currency-input";
import { Field, FieldLabel } from "@/components/ui/field";

const setup = (props: Partial<CurrencyInputProps> = {}) => {
  const onValueChange = vi.fn();
  const view = render(
    <CurrencyInput aria-label="Price" currency="USD" onValueChange={onValueChange} {...props} />,
  );
  return { onValueChange, ...view };
};
const field = () => screen.getByRole<HTMLInputElement>("textbox");

describe("CurrencyInput", () => {
  it("groups thousands while typing and gives the amount and its cents", async () => {
    const { onValueChange } = setup();
    await userEvent.type(field(), "1234567.5");
    expect(field()).toHaveValue("1,234,567.5");
    expect(onValueChange).toHaveBeenLastCalledWith(1234567.5, {
      minor: 123456750,
      text: "1,234,567.5",
    });
    await userEvent.tab();
    expect(field()).toHaveValue("1,234,567.50");
  });

  it("gives whole cents without rounding errors", async () => {
    const { onValueChange } = setup();
    await userEvent.type(field(), "1.15");
    expect(onValueChange).toHaveBeenLastCalledWith(1.15, expect.objectContaining({ minor: 115 }));
  });

  it("follows the locale, and takes either mark as the decimal point", async () => {
    setup({ locale: "de-DE", currency: "EUR" });
    await userEvent.type(field(), "1234.5");
    expect(field()).toHaveValue("1.234,5");
    await userEvent.clear(field());
    await userEvent.type(field(), "1234,56");
    expect(field()).toHaveValue("1.234,56");
    expect(screen.getByText("€").closest("[data-align]")).toHaveAttribute(
      "data-align",
      "inline-end",
    );
  });

  it("limits decimals to the currency's", async () => {
    const { rerender } = setup();
    await userEvent.type(field(), "1.239");
    expect(field()).toHaveValue("1.23");
    rerender(<CurrencyInput key="yen" aria-label="Price" currency="JPY" />);
    await userEvent.type(field(), "1500.7");
    expect(field()).toHaveValue("15,007");
  });

  it.each([
    ["€1.234,50", "1,234.50"],
    ["1,234.50", "1,234.50"],
    ["1,234", "1,234"],
    ["1.234.567", "1,234,567"],
    ["12,5", "12.5"],
    ["USD 99", "99"],
  ])("understands a pasted %s", async (pasted, shown) => {
    setup();
    await userEvent.click(field());
    await userEvent.paste(pasted);
    expect(field()).toHaveValue(shown);
  });

  it("deletes through the grouping and keeps the cursor in place", async () => {
    setup({ defaultValue: 1234567 });
    expect(field()).toHaveValue("1,234,567.00");
    await userEvent.type(field(), "{Backspace}", {
      initialSelectionStart: 6,
      initialSelectionEnd: 6,
    });
    expect(field()).toHaveValue("123,567.00");
    expect(field().selectionStart).toBe(3);
    await userEvent.keyboard("9");
    expect(field()).toHaveValue("1,239,567.00");
    expect(field().selectionStart).toBe(5);
  });

  it("starts a decimal with a zero and drops leading ones", async () => {
    setup();
    await userEvent.type(field(), ".5");
    expect(field()).toHaveValue("0.5");
    await userEvent.clear(field());
    await userEvent.type(field(), "05");
    expect(field()).toHaveValue("5");
  });

  it("takes a minus only when allowed", async () => {
    const { onValueChange, rerender } = setup();
    await userEvent.type(field(), "-5");
    expect(field()).toHaveValue("5");
    rerender(
      <CurrencyInput
        key="negative"
        aria-label="Price"
        currency="USD"
        allowNegative
        onValueChange={onValueChange}
      />,
    );
    await userEvent.type(field(), "-5");
    expect(field()).toHaveValue("-5");
    expect(onValueChange).toHaveBeenLastCalledWith(-5, expect.objectContaining({ minor: -500 }));
  });

  it("gives null when emptied, and follows a value set from outside", async () => {
    const { onValueChange, rerender } = setup({ value: 5 });
    await userEvent.clear(field());
    expect(onValueChange).toHaveBeenLastCalledWith(null, { minor: null, text: "" });
    rerender(<CurrencyInput aria-label="Price" currency="USD" value={1200} />);
    expect(field()).toHaveValue("1,200.00");
  });

  it("submits a plain number, joins a Field and forwards its ref", async () => {
    const ref = React.createRef<HTMLInputElement>();
    const { container } = render(
      <form>
        <Field>
          <FieldLabel>Budget</FieldLabel>
          <CurrencyInput ref={ref} currency="EUR" name="budget" defaultValue={1234.5} />
        </Field>
      </form>,
    );
    expect(screen.getByLabelText("Budget")).toBe(ref.current);
    expect(ref.current).toHaveAccessibleDescription("€");
    const data = new FormData(container.querySelector("form") as HTMLFormElement);
    expect([...data]).toEqual([["budget", "1234.5"]]);
  });
});
