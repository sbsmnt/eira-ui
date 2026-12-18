import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Field, FieldLabel } from "@/components/ui/field";
import { formatMask, MaskedInput, masks } from "@/components/ui/masked-input";

describe("formatMask", () => {
  it("adds the mask's characters only once something follows them", () => {
    expect(formatMask("31", "99/99")).toEqual({ text: "31", value: "31", complete: false });
    expect(formatMask("311", "99/99").text).toBe("31/1");
    expect(formatMask("3112", "99/99")).toEqual({ text: "31/12", value: "3112", complete: true });
  });

  it("skips what doesn't fit, and takes escaped characters as they are", () => {
    expect(formatMask("a1b2", "99")).toEqual({ text: "12", value: "12", complete: true });
    expect(formatMask("55", "+\\9 99").text).toBe("+9 55");
  });

  it("closes with the mask's last characters", () => {
    expect(formatMask("12", "(99)").text).toBe("(12)");
  });
});

const field = () => screen.getByRole<HTMLInputElement>("textbox");

describe("MaskedInput", () => {
  it("formats while typing and reports the bare value", async () => {
    const onValueChange = vi.fn();
    render(<MaskedInput aria-label="Date" mask={masks.date} onValueChange={onValueChange} />);
    await userEvent.type(field(), "31122026");
    expect(field()).toHaveValue("31/12/2026");
    expect(onValueChange).toHaveBeenLastCalledWith("31122026", {
      text: "31/12/2026",
      complete: true,
    });
  });

  it("ignores characters that don't fit and any past the end", async () => {
    render(<MaskedInput aria-label="Time" mask={masks.time} />);
    await userEvent.type(field(), "1x2:3 456");
    expect(field()).toHaveValue("12:34");
  });

  it("accepts a paste with or without punctuation", async () => {
    render(<MaskedInput aria-label="Date" mask={masks.date} />);
    await userEvent.click(field());
    await userEvent.paste("31/12/2026");
    expect(field()).toHaveValue("31/12/2026");
    await userEvent.clear(field());
    await userEvent.paste("31122026");
    expect(field()).toHaveValue("31/12/2026");
  });

  it("deletes straight through the punctuation", async () => {
    render(<MaskedInput aria-label="Code" mask="(99)" defaultValue="12" />);
    expect(field()).toHaveValue("(12)");
    await userEvent.click(field());
    await userEvent.keyboard("{Backspace}");
    expect(field()).toHaveValue("(1");
    await userEvent.keyboard("{Backspace}{Backspace}");
    expect(field()).toHaveValue("");
  });

  it("keeps the cursor in place when editing in the middle", async () => {
    render(<MaskedInput aria-label="Date" mask={masks.date} defaultValue="31122026" />);
    await userEvent.type(field(), "0", { initialSelectionStart: 3, initialSelectionEnd: 4 });
    expect(field()).toHaveValue("31/02/2026");
    expect(field().selectionStart).toBe(4);
  });

  it("changes mask with what's typed", async () => {
    render(<MaskedInput aria-label="Card" mask={masks.card} />);
    await userEvent.type(field(), "37828");
    expect(field()).toHaveValue("3782 8");
    await userEvent.type(field(), "2246310005");
    expect(field()).toHaveValue("3782 822463 10005");
  });

  it("keeps a value that its owner doesn't change", async () => {
    render(<MaskedInput aria-label="Time" mask={masks.time} value="12" />);
    await userEvent.type(field(), "3");
    expect(field()).toHaveValue("12");
  });

  it("turns letters into capitals", async () => {
    render(<MaskedInput aria-label="Code" mask="aa-99" uppercase />);
    await userEvent.type(field(), "ab12");
    expect(field()).toHaveValue("AB-12");
  });

  it("shows what's left of the guide, out of sight of screen readers", async () => {
    const { container } = render(
      <MaskedInput aria-label="Date" mask={masks.date} guide="DD/MM/YYYY" />,
    );
    expect(field()).toHaveAttribute("placeholder", "DD/MM/YYYY");
    await userEvent.type(field(), "3112");
    expect(container.querySelector("[aria-hidden=true]")).toHaveTextContent("31/12/YYYY");
  });

  it("joins a Field and forwards its ref", () => {
    const ref = React.createRef<HTMLInputElement>();
    render(
      <Field disabled>
        <FieldLabel>Expiry</FieldLabel>
        <MaskedInput ref={ref} mask={masks.expiry} />
      </Field>,
    );
    expect(screen.getByLabelText("Expiry")).toBe(ref.current);
    expect(ref.current).toBeDisabled();
    expect(ref.current).toHaveAttribute("inputmode", "numeric");
  });
});
