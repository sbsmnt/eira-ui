import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { type AiModel, ModelSelector } from "@/components/ui/model-selector";

const models: AiModel[] = [
  {
    id: "big",
    name: "Summit Large",
    provider: "Summit",
    contextWindow: 400_000,
    price: { input: 5, output: 25 },
    features: ["Images", "Tools"],
  },
  { id: "wide", name: "Breeze Pro", provider: "Breeze", contextWindow: 2_000_000 },
  { id: "small", name: "Summit Small", provider: "Summit", price: { input: 0.3, output: 1.2 } },
  {
    id: "locked",
    name: "Quill Max",
    provider: "Quill",
    disabled: true,
    disabledReason: "Needs the Team plan",
  },
];

const open = () => userEvent.click(screen.getByRole("button"));
const names = () => screen.getAllByRole("option").map((option) => option.textContent);

describe("ModelSelector", () => {
  it("names the chosen model and groups the rest by provider", async () => {
    render(<ModelSelector models={models} defaultValue="small" locale="en" />);
    expect(screen.getByRole("button", { name: "Model: Summit Small" })).toBeInTheDocument();
    await open();
    expect(names()).toEqual(["Summit Large", "Summit Small", "Breeze Pro", "Quill Max"]);
    const summit = screen.getByRole("group", { name: "Summit" });
    expect(within(summit).getAllByRole("option")).toHaveLength(2);
    expect(screen.getByRole("option", { name: "Summit Small" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("$0.3 per 1M")).toBeInTheDocument();
  });

  it("moves through the list in the order it's drawn, with the details following", async () => {
    const onValueChange = vi.fn();
    render(
      <ModelSelector
        models={models}
        defaultValue="big"
        onValueChange={onValueChange}
        locale="en"
      />,
    );
    await open();
    await waitFor(() => expect(screen.getByRole("listbox")).toHaveFocus());
    expect(screen.getByText("400K tokens")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Summit Large" })).toHaveAccessibleDescription(
      /\$25 per 1M/,
    );
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getByText("2M tokens")).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("wide");
    expect(screen.getByRole("button", { name: "Model: Breeze Pro" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("says why a model can't be picked, and doesn't pick it", async () => {
    const onValueChange = vi.fn();
    render(<ModelSelector models={models} onValueChange={onValueChange} />);
    expect(screen.getByRole("button", { name: "Model: Choose a model" })).toBeInTheDocument();
    await open();
    await waitFor(() => expect(screen.getByRole("listbox")).toHaveFocus());
    await userEvent.keyboard("{End}{Enter}");
    expect(screen.getByText("Needs the Team plan")).toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("searches names, providers and features", async () => {
    render(<ModelSelector models={models} searchable />);
    await open();
    const search = screen.getByRole("combobox", { name: "Search models" });
    await userEvent.type(search, "summit tools");
    expect(names()).toEqual(["Summit Large"]);
    await userEvent.clear(search);
    await userEvent.type(search, "zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No models found.")).toBeInTheDocument();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(search).toBeInTheDocument();
  });

  it("shows settings under the list, and no panel when there's nothing for it", async () => {
    render(
      <ModelSelector models={[{ id: "a", name: "Fast" }]}>
        <button type="button">Think longer</button>
      </ModelSelector>,
    );
    await open();
    expect(screen.getByRole("button", { name: "Think longer" })).toBeInTheDocument();
    expect(screen.getAllByText("Fast")).toHaveLength(1);
  });
});
