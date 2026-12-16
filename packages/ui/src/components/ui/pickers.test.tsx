import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Combobox, type ComboboxOption } from "./combobox";
import { Field, FieldDescription, FieldLabel } from "./field";
import { NumberInput } from "./number-input";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

describe("Popover", () => {
  it("opens from its trigger and closes with Escape", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Share</PopoverTrigger>
        <PopoverContent aria-label="Share options">Copy link</PopoverContent>
      </Popover>,
    );
    const trigger = screen.getByRole("button", { name: "Share" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    expect(screen.getByRole("dialog", { name: "Share options" })).toHaveTextContent("Copy link");
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("Select", () => {
  function Country({ onValueChange }: { onValueChange?: (value: string) => void }) {
    return (
      <Field required>
        <FieldLabel>Country</FieldLabel>
        <Select onValueChange={onValueChange}>
          <SelectTrigger>
            <SelectValue placeholder="Choose a country" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pt">Portugal</SelectItem>
            <SelectItem value="es" description="Includes the Canary Islands">
              Spain
            </SelectItem>
          </SelectContent>
        </Select>
        <FieldDescription>Where we ship to.</FieldDescription>
      </Field>
    );
  }

  it("is labelled by its Field and shows the placeholder", () => {
    render(<Country />);
    const trigger = screen.getByRole("combobox", { name: "Country" });
    expect(trigger).toHaveTextContent("Choose a country");
    expect(trigger).toHaveAccessibleDescription("Where we ship to.");
    expect(trigger).toHaveAttribute("aria-required", "true");
  });

  it("picks an option with the mouse", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Country onValueChange={onValueChange} />);
    await user.click(screen.getByRole("combobox", { name: "Country" }));
    await user.click(await screen.findByRole("option", { name: /Spain/ }));
    expect(onValueChange).toHaveBeenCalledWith("es");
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveTextContent("Spain");
    // The description belongs to the option, not to the chosen value.
    expect(screen.getByRole("combobox", { name: "Country" })).not.toHaveTextContent("Canary");
  });
});

const frameworks: ComboboxOption[] = [
  { value: "next", label: "Next.js", description: "React framework" },
  { value: "remix", label: "Remix" },
  { value: "astro", label: "Astro" },
  { value: "svelte", label: "SvelteKit", disabled: true },
  { value: "nuxt", label: "Nuxt", description: "Vue framework" },
];

describe("Combobox", () => {
  function Example({ onValueChange }: { onValueChange?: (value: string | null) => void }) {
    const [value, setValue] = useState<string | null>(null);
    return (
      <Field>
        <FieldLabel>Framework</FieldLabel>
        <Combobox
          options={frameworks}
          value={value}
          onValueChange={(next) => {
            setValue(next);
            onValueChange?.(next);
          }}
          placeholder="Search frameworks"
          emptyText="Nothing found."
        />
      </Field>
    );
  }

  it("filters as you type, accents and case aside, and searches descriptions", async () => {
    const user = userEvent.setup();
    render(<Example />);
    const input = screen.getByRole("combobox", { name: "Framework" });
    await user.type(input, "VUE");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["NuxtVue framework"]);
    await user.clear(input);
    await user.type(input, "zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("Nothing found.")).toBeInTheDocument();
  });

  it("moves with the arrow keys, skips disabled options and picks with Enter", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox", { name: "Framework" });
    await user.click(input);
    expect(input).toHaveAttribute("aria-expanded", "true");
    const activeLabel = () =>
      document.getElementById(input.getAttribute("aria-activedescendant") ?? "")?.textContent;
    expect(activeLabel()).toMatch(/^Next\.js/);

    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(activeLabel()).toMatch(/^Nuxt/);
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("nuxt");
    expect(input).toHaveValue("Nuxt");
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("picks with a click, and clears", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox", { name: "Framework" });
    await user.click(input);
    await user.click(screen.getByRole("option", { name: /Astro/ }));
    expect(input).toHaveValue("Astro");
    expect(input).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(input).toHaveValue("");
  });

  it("puts back the chosen label when typing is abandoned", async () => {
    const user = userEvent.setup();
    render(<Example />);
    const input = screen.getByRole("combobox", { name: "Framework" });
    await user.click(input);
    await user.keyboard("{Enter}");
    expect(input).toHaveValue("Next.js");
    await user.type(input, "xyz");
    expect(input).toHaveValue("Next.jsxyz");
    await user.keyboard("{Escape}");
    expect(input).toHaveValue("Next.js");
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
});

describe("NumberInput", () => {
  it("shows the formatted value, and plain digits while editing", async () => {
    const user = userEvent.setup();
    render(
      <Field>
        <FieldLabel>Price</FieldLabel>
        <NumberInput
          defaultValue={1234.5}
          step={0.5}
          locale="en-US"
          formatOptions={{ style: "currency", currency: "EUR" }}
        />
      </Field>,
    );
    const input = screen.getByRole("spinbutton", { name: "Price" });
    expect(input).toHaveValue("€1,234.50");
    expect(input).toHaveAttribute("aria-valuetext", "€1,234.50");
    await user.click(input);
    expect(input).toHaveValue("1234.5");
    await user.keyboard("{ArrowUp}");
    expect(input).toHaveValue("1235");
    await user.tab();
    expect(input).toHaveValue("€1,235.00");
  });

  it("parses typed numbers in the locale and clamps them", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <NumberInput aria-label="Amount" locale="de-DE" max={5000} onValueChange={onValueChange} />,
    );
    const input = screen.getByRole("spinbutton", { name: "Amount" });
    await user.type(input, "1.234,5");
    await user.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(1235);
    await user.clear(input);
    await user.type(input, "99999{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(5000);
    expect(input).toHaveValue("5000");
    await user.clear(input);
    await user.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("steps with keys and buttons, and stops at the limits", async () => {
    const user = userEvent.setup();
    render(<NumberInput aria-label="Guests" defaultValue={2} min={1} max={30} />);
    const input = screen.getByRole("spinbutton", { name: "Guests" });
    const decrease = screen.getByRole("button", { name: "Decrease" });

    await user.click(screen.getByRole("button", { name: "Increase" }));
    expect(input).toHaveValue("3");
    await user.click(decrease);
    await user.click(decrease);
    expect(input).toHaveValue("1");
    expect(decrease).toBeDisabled();

    await user.click(input);
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(input).toHaveValue("11");
    await user.keyboard("{End}");
    expect(input).toHaveValue("30");
    await user.keyboard("{Home}");
    expect(input).toHaveValue("1");
    expect(input).toHaveAttribute("aria-valuemin", "1");
    expect(input).toHaveAttribute("aria-valuemax", "30");
  });
});
