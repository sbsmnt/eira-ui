import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AddressAutocomplete,
  type AddressAutocompleteProps,
  type AddressSuggestion,
} from "@/components/ui/address-autocomplete";
import { Field, FieldLabel } from "@/components/ui/field";

const maple: AddressSuggestion = {
  id: "1",
  label: "12 Maple Street",
  description: "Northfield",
  address: { line1: "12 Maple Street", city: "Northfield" },
};
const mill: AddressSuggestion = { id: "2", label: "4 Mill Lane", description: "Easton" };

const setup = (props: Partial<AddressAutocompleteProps> = {}) => {
  const search = vi.fn<AddressAutocompleteProps["search"]>(async () => [maple, mill]);
  const onAddressSelect = vi.fn();
  render(
    <AddressAutocomplete
      aria-label="Address"
      search={search}
      onAddressSelect={onAddressSelect}
      debounce={20}
      {...props}
    />,
  );
  return { search, onAddressSelect };
};
const field = () => screen.getByRole("combobox");

describe("AddressAutocomplete", () => {
  it("waits for enough letters and a pause, then searches", async () => {
    const { search } = setup();
    await userEvent.type(field(), "ma");
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(search).not.toHaveBeenCalled();
    await userEvent.type(field(), "ple");
    expect(await screen.findAllByRole("option")).toHaveLength(2);
    await waitFor(() => expect(search).toHaveBeenLastCalledWith("maple", expect.anything()));
    expect(screen.getByText("2 addresses found")).toBeInTheDocument();
    // What was typed stands out.
    expect(screen.getByText("Maple").tagName).toBe("STRONG");
  });

  it("gives the address picked with the keyboard", async () => {
    const { onAddressSelect } = setup();
    await userEvent.type(field(), "maple");
    await screen.findAllByRole("option");
    await userEvent.keyboard("{Enter}");
    expect(field()).toHaveValue("12 Maple Street");
    await waitFor(() => expect(onAddressSelect).toHaveBeenCalledWith(maple.address, maple));
    expect(field()).toHaveAttribute("aria-expanded", "false");
  });

  it("ignores an answer to an older search, and aborts it", async () => {
    const signals: AbortSignal[] = [];
    const answers: ((items: AddressSuggestion[]) => void)[] = [];
    setup({
      search: (_query, { signal }) => {
        signals.push(signal);
        return new Promise((done) => answers.push(done));
      },
    });
    await userEvent.type(field(), "map");
    await waitFor(() => expect(answers).toHaveLength(1));
    await userEvent.type(field(), "le");
    await waitFor(() => expect(answers).toHaveLength(2));
    expect(signals[0]?.aborted).toBe(true);
    await act(async () => answers[1]?.([maple]));
    await act(async () => answers[0]?.([mill]));
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option")).toHaveTextContent("12 Maple Street");
  });

  it("remembers answers it already has", async () => {
    const { search } = setup();
    await userEvent.type(field(), "maple");
    await screen.findAllByRole("option");
    await userEvent.type(field(), "s");
    await waitFor(() => expect(search).toHaveBeenCalledTimes(2));
    await userEvent.keyboard("{Backspace}");
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(search).toHaveBeenCalledTimes(2);
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it("says when the search fails, and tries again", async () => {
    const search = vi
      .fn<AddressAutocompleteProps["search"]>()
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValue([maple]);
    setup({ search });
    await userEvent.type(field(), "maple");
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't look up addresses.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("option")).toBeInTheDocument();
  });

  it("fetches the full address in the same session, and can retry that too", async () => {
    const resolve = vi
      .fn<NonNullable<AddressAutocompleteProps["resolve"]>>()
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValue({ line1: "4 Mill Lane", city: "Easton" });
    const { search, onAddressSelect } = setup({ resolve });
    await userEvent.type(field(), "mill");
    await screen.findAllByRole("option");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(onAddressSelect).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(onAddressSelect).toHaveBeenCalledWith({ line1: "4 Mill Lane", city: "Easton" }, mill),
    );
    const session = search.mock.calls[0]?.[1].session;
    expect(resolve.mock.calls.map((call) => call[1].session)).toEqual([session, session]);
    await userEvent.clear(field());
    await userEvent.type(field(), "other");
    await waitFor(() => expect(search).toHaveBeenCalledTimes(2));
    expect(search.mock.calls[1]?.[1].session).not.toBe(session);
  });

  it("keeps an address typed by hand", async () => {
    setup({ search: async () => [] });
    await userEvent.type(field(), "Somewhere else");
    expect(await screen.findAllByText(/No address found/)).not.toHaveLength(0);
    await userEvent.tab();
    expect(field()).toHaveValue("Somewhere else");
  });

  it("joins a Field and forwards its ref", () => {
    const ref = React.createRef<HTMLInputElement>();
    render(
      <Field disabled>
        <FieldLabel>Home</FieldLabel>
        <AddressAutocomplete ref={ref} search={async () => []} />
      </Field>,
    );
    expect(screen.getByLabelText("Home")).toBe(ref.current);
    expect(ref.current).toBeDisabled();
  });
});
