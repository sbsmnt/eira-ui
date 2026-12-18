import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Field, FieldLabel } from "@/components/ui/field";
import { MultiSelect, type MultiSelectProps } from "@/components/ui/multi-select";

const options = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
  { value: "c", label: "Cherry", disabled: true },
  { value: "d", label: "Dátil" },
];

const setup = (props: Partial<MultiSelectProps> = {}) => {
  const onValueChange = vi.fn();
  const view = render(
    <MotionConfig reducedMotion="always">
      <MultiSelect aria-label="Fruit" options={options} onValueChange={onValueChange} {...props} />
    </MotionConfig>,
  );
  return { onValueChange, ...view };
};
const field = () => screen.getByRole("combobox");
const option = (name: string) => screen.getByRole("option", { name });

describe("MultiSelect", () => {
  it("stays open while picking, and picking again takes an option away", async () => {
    const { onValueChange } = setup();
    await userEvent.click(field());
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
    await userEvent.click(option("Banana"));
    await userEvent.click(option("Apple"));
    expect(onValueChange).toHaveBeenLastCalledWith(["b", "a"]);
    expect(option("Apple")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("status")).toHaveTextContent("2 selected: Banana, Apple");
    await userEvent.click(option("Banana"));
    expect(onValueChange).toHaveBeenLastCalledWith(["a"]);
  });

  it("filters without accents and picks with Enter", async () => {
    const { onValueChange } = setup();
    await userEvent.type(field(), "datil{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["d"]);
    expect(field()).toHaveValue("");
    expect(screen.getAllByRole("option")).toHaveLength(4);
  });

  it("skips disabled options with the arrow keys", async () => {
    const { onValueChange } = setup();
    await userEvent.click(field());
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["d"]);
    await userEvent.click(option("Cherry"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("highlights the last chip with Backspace, then removes it", async () => {
    const { onValueChange } = setup({ defaultValue: ["a", "b"] });
    await userEvent.click(field());
    await userEvent.keyboard("{Backspace}");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith(["a"]);
  });

  it("removes one chip or all of them without opening the list", async () => {
    const { onValueChange } = setup({ defaultValue: ["a", "b"] });
    await userEvent.click(screen.getByRole("button", { name: "Remove Apple" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["b"]);
    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(field()).toHaveFocus();
  });

  it("stops at the limit but still lets go of what's chosen", async () => {
    const { onValueChange } = setup({ defaultValue: ["a"], max: 1 });
    await userEvent.click(field());
    expect(option("Banana")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(/the most you can pick: 1/)).toBeInTheDocument();
    await userEvent.click(option("Banana"));
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(option("Apple"));
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("folds extra chips into a count until it's opened", async () => {
    setup({ defaultValue: ["a", "b", "d"], maxVisible: 1 });
    expect(screen.getByText("+2")).toHaveAttribute("title", "Banana, Dátil");
    expect(screen.queryByRole("button", { name: "Remove Banana" })).not.toBeInTheDocument();
    await userEvent.click(field());
    expect(screen.getByRole("button", { name: "Remove Banana" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("+2")).not.toBeInTheDocument());
  });

  it("closes on Escape and drops the search", async () => {
    setup();
    await userEvent.type(field(), "ban{Escape}");
    expect(field()).toHaveValue("");
    expect(field()).toHaveAttribute("aria-expanded", "false");
  });

  it("submits each value, joins a Field and forwards its ref", () => {
    const ref = React.createRef<HTMLInputElement>();
    const { container } = render(
      <form>
        <Field>
          <FieldLabel>Fruit</FieldLabel>
          <MultiSelect ref={ref} options={options} name="fruit" defaultValue={["b", "a"]} />
        </Field>
        <Field disabled>
          <FieldLabel>More</FieldLabel>
          <MultiSelect options={options} name="more" defaultValue={["a"]} />
        </Field>
      </form>,
    );
    expect(screen.getByLabelText("Fruit")).toBe(ref.current);
    expect(screen.getByLabelText("More")).toBeDisabled();
    const data = new FormData(container.querySelector("form") as HTMLFormElement);
    expect([...data]).toEqual([
      ["fruit", "b"],
      ["fruit", "a"],
    ]);
  });
});
