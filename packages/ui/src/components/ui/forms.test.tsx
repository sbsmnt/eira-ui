import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { Checkbox } from "./checkbox";
import { Field, FieldLabel } from "./field";
import { FileUpload, FileUploadDropzone, FileUploadList, formatBytes } from "./file-upload";
import { Form, FormField, FormSubmit, useForm } from "./form";
import { Input } from "./input";
import { Label } from "./label";
import { TagInput } from "./tag-input";

describe("Label", () => {
  it("labels its control and marks it required", () => {
    render(
      <>
        <Checkbox id="terms" />
        <Label htmlFor="terms" required>
          Accept the terms
        </Label>
      </>,
    );
    expect(screen.getByRole("checkbox", { name: /Accept the terms/ })).toBeInTheDocument();
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("TagInput", () => {
  function Tags(props: { onValueChange?: (tags: string[]) => void; max?: number }) {
    return (
      <Field>
        <FieldLabel>Topics</FieldLabel>
        <TagInput name="topics" defaultValue={["react"]} {...props} />
      </Field>
    );
  }

  it("adds tags with Enter and commas, and from a pasted list", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Tags onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Topics" });
    await user.type(input, "motion{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["react", "motion"]);
    await user.type(input, "radix,");
    expect(onValueChange).toHaveBeenLastCalledWith(["react", "motion", "radix"]);
    await user.click(input);
    await user.paste("tailwind, vitest\nbiome");
    expect(onValueChange).toHaveBeenLastCalledWith([
      "react",
      "motion",
      "radix",
      "tailwind",
      "vitest",
      "biome",
    ]);
    expect(document.querySelectorAll('input[type=hidden][name="topics"]')).toHaveLength(6);
  });

  it("doesn't duplicate tags, and removes the last one on a second Backspace", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Tags onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Topics" });
    await user.type(input, "react{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("{Backspace}");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.querySelector("[data-slot=tag]")).toHaveAttribute("data-armed");
    await user.keyboard("{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("keeps text that validate refuses, so it can be fixed", async () => {
    const user = userEvent.setup();
    render(
      <Field>
        <FieldLabel>Emails</FieldLabel>
        <TagInput validate={(tag) => tag.includes("@")} />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Emails" });
    await user.type(input, "alex{Enter}");
    expect(input).toHaveValue("alex");
    expect(document.querySelector("[data-slot=tag]")).toBeNull();
    await user.type(input, "@example.com{Enter}");
    expect(input).toHaveValue("");
    expect(screen.getByText("alex@example.com")).toBeInTheDocument();
  });

  it("removes a tag with its button and stops at max", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Tags onValueChange={onValueChange} max={2} />);
    const input = screen.getByRole("textbox", { name: "Topics" });
    await user.type(input, "a{Enter}");
    expect(input).toHaveAttribute("readonly");
    await user.click(screen.getByRole("button", { name: "Remove react" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["a"]);
  });
});

describe("FileUpload", () => {
  const png = (name: string, size = 10) =>
    new File([new Uint8Array(size)], name, { type: "image/png" });

  it("adds dropped files and turns away the wrong type or size", async () => {
    // jsdom's object URLs can't read Vitest-made Blobs; the preview only needs a string.
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const onValueChange = vi.fn();
    const onReject = vi.fn();
    render(
      <FileUpload
        multiple
        accept="image/*"
        maxSize={100}
        onValueChange={onValueChange}
        onReject={onReject}
      >
        <FileUploadDropzone />
        <FileUploadList />
      </FileUpload>,
    );
    const zone = screen.getByRole("button", { name: /drop files here/i });
    const good = png("a.png");
    const big = png("big.png", 500);
    const pdf = new File(["x"], "doc.pdf", { type: "application/pdf" });
    fireEvent.drop(zone, { dataTransfer: { files: [good, big, pdf] } });
    // Vitest can't deep-compare jsdom Files, so compare them by identity.
    const added = onValueChange.mock.lastCall?.[0] as File[];
    expect(added).toHaveLength(1);
    expect(added[0]).toBe(good);
    const rejected = onReject.mock.lastCall?.[0] as { file: File; reason: string }[];
    expect(rejected.map((r) => [r.file === big, r.file === pdf, r.reason])).toEqual([
      [true, false, "size"],
      [false, true, "type"],
    ]);
    expect(await screen.findByText("a.png")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Remove a.png" }));
    expect(onValueChange.mock.lastCall?.[0]).toHaveLength(0);
  });

  it("formats sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2_500_000)).toBe("2.4 MB");
  });
});

describe("Form", () => {
  const schema = z.object({
    email: z.email("Enter a valid email"),
    name: z.string().min(2, "At least 2 characters"),
  });

  function Signup({ onSubmit }: { onSubmit: (values: z.infer<typeof schema>) => unknown }) {
    const form = useForm({ schema, defaultValues: { email: "", name: "" }, onSubmit });
    return (
      <Form form={form}>
        <FormField form={form} name="name" label="Name" render={(f) => <Input {...f} />} />
        <FormField form={form} name="email" label="Email" render={(f) => <Input {...f} />} />
        <FormSubmit form={form}>Sign up</FormSubmit>
      </Form>
    );
  }

  it("checks a field once it's left, and clears the error as soon as it's fixed", async () => {
    const user = userEvent.setup();
    render(<Signup onSubmit={vi.fn()} />);
    const name = screen.getByRole("textbox", { name: "Name" });
    await user.type(name, "A");
    expect(name).not.toHaveAttribute("aria-invalid");
    await user.tab();
    await waitFor(() => expect(name).toHaveAttribute("aria-invalid", "true"));
    expect(name).toHaveAccessibleDescription("At least 2 characters");
    await user.type(name, "da");
    await waitFor(() => expect(name).not.toHaveAttribute("aria-invalid"));
  });

  it("focuses the first invalid field on submit, then submits parsed values", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Signup onSubmit={onSubmit} />);
    await user.click(screen.getByRole("button", { name: "Sign up" }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus());
    expect(screen.getByText("Enter a valid email")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Ada");
    await user.type(screen.getByRole("textbox", { name: "Email" }), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Sign up" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ name: "Ada", email: "ada@example.com" }),
    );
  });

  it("shows errors returned from onSubmit", async () => {
    const user = userEvent.setup();
    render(<Signup onSubmit={async () => ({ errors: { email: "Already registered" } })} />);
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Ada");
    await user.type(screen.getByRole("textbox", { name: "Email" }), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Sign up" }));
    expect(await screen.findByText("Already registered")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus());
  });
});
