import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { InlineEdit } from "./inline-edit";
import { type Signature, SignaturePad } from "./signature-pad";
import { SortableList } from "./sortable-list";

type Task = { id: string; title: string };
const tasks: Task[] = [
  { id: "a", title: "Write brief" },
  { id: "b", title: "Draw wireframes" },
  { id: "c", title: "Ship it" },
];

function Tasks({ onEnd }: { onEnd?: (items: Task[]) => void }) {
  const [items, setItems] = useState(tasks);
  return (
    <SortableList
      aria-label="Tasks"
      items={items}
      onReorder={setItems}
      onReorderEnd={onEnd}
      getKey={(task) => task.id}
      getLabel={(task) => task.title}
    >
      {(task) => task.title}
    </SortableList>
  );
}

const order = () => screen.getAllByRole("listitem").map((item) => item.textContent?.trim() ?? "");

describe("SortableList", () => {
  it("is a list whose rows each have a labelled handle", () => {
    render(<Tasks />);
    expect(screen.getByRole("list", { name: "Tasks" })).toBeInTheDocument();
    expect(order()).toEqual(["Write brief", "Draw wireframes", "Ship it"]);
    const handle = screen.getByRole("button", { name: "Move Write brief" });
    expect(handle).toHaveAccessibleDescription(/Space to pick up/);
  });

  it("moves a row from the keyboard and announces each step", async () => {
    const user = userEvent.setup();
    const onEnd = vi.fn();
    render(<Tasks onEnd={onEnd} />);
    screen.getByRole("button", { name: "Move Write brief" }).focus();
    await user.keyboard(" ");
    expect(screen.getByRole("status")).toHaveTextContent("Write brief picked up, position 1 of 3");
    expect(screen.getByRole("button", { name: "Move Write brief" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.keyboard("{ArrowDown}");
    expect(order()).toEqual(["Draw wireframes", "Write brief", "Ship it"]);
    expect(screen.getByRole("status")).toHaveTextContent("Write brief moved, position 2 of 3");
    expect(screen.getByRole("button", { name: "Move Write brief" })).toHaveFocus();
    await user.keyboard("{End}{Enter}");
    expect(order()).toEqual(["Draw wireframes", "Ship it", "Write brief"]);
    expect(screen.getByRole("status")).toHaveTextContent("Write brief dropped, position 3 of 3");
    expect(onEnd).toHaveBeenCalledWith([tasks[1], tasks[2], tasks[0]]);
  });

  it("puts the row back on Escape, and ignores arrows until it's picked up", async () => {
    const user = userEvent.setup();
    render(<Tasks />);
    screen.getByRole("button", { name: "Move Ship it" }).focus();
    await user.keyboard("{ArrowUp}");
    expect(order()).toEqual(["Write brief", "Draw wireframes", "Ship it"]);
    await user.keyboard(" {ArrowUp}{ArrowUp}");
    expect(order()).toEqual(["Ship it", "Write brief", "Draw wireframes"]);
    await user.keyboard("{Escape}");
    expect(order()).toEqual(["Write brief", "Draw wireframes", "Ship it"]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Cancelled. Ship it is back at position 3 of 3",
    );
  });
});

function Name({
  save,
  validate,
}: {
  save?: (value: string) => void | Promise<void>;
  validate?: (value: string) => string | undefined;
}) {
  const [name, setName] = useState("Atlas");
  return (
    <>
      <InlineEdit
        label="Project name"
        value={name}
        validate={validate}
        onValueChange={async (next) => {
          await save?.(next);
          setName(next);
        }}
      />
      <button type="button">Elsewhere</button>
    </>
  );
}

describe("InlineEdit", () => {
  it("edits on click, saves on Enter and gives focus back", async () => {
    const user = userEvent.setup();
    render(<Name />);
    const text = screen.getByRole("button", { name: "Atlas" });
    expect(text).toHaveAccessibleDescription("Edit Project name");
    await user.click(text);
    const field = screen.getByRole("textbox", { name: "Project name" });
    expect(field).toHaveFocus();
    expect(field).toHaveValue("Atlas");
    await user.clear(field);
    await user.type(field, "Orion{Enter}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Orion" })).toHaveFocus());
  });

  it("cancels on Escape", async () => {
    const user = userEvent.setup();
    render(<Name />);
    await user.click(screen.getByRole("button", { name: "Atlas" }));
    await user.type(screen.getByRole("textbox"), " changed{Escape}");
    expect(screen.getByRole("button", { name: "Atlas" })).toHaveFocus();
  });

  it("keeps the field open with an error that fails validation, and saves on blur", async () => {
    const user = userEvent.setup();
    render(<Name validate={(value) => (value ? undefined : "A name is required.")} />);
    await user.click(screen.getByRole("button", { name: "Atlas" }));
    const field = screen.getByRole("textbox");
    await user.clear(field);
    await user.keyboard("{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("A name is required.");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("A name is required.");
    await user.type(field, "Vega");
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(await screen.findByRole("button", { name: "Vega" })).toBeInTheDocument();
  });

  it("waits for a save and shows its error if it fails", async () => {
    const user = userEvent.setup();
    let fail: (reason: Error) => void = () => {};
    const save = vi.fn(
      () =>
        new Promise<void>((_, reject) => {
          fail = reject;
        }),
    );
    render(<Name save={save} />);
    await user.click(screen.getByRole("button", { name: "Atlas" }));
    await user.type(screen.getByRole("textbox"), "!{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Saving…");
    expect(screen.getByRole("textbox")).toHaveAttribute("readonly");
    await act(async () => fail(new Error("That name is taken.")));
    expect(screen.getByRole("alert")).toHaveTextContent("That name is taken.");
    expect(screen.getByRole("textbox")).toHaveValue("Atlas!");
  });
});

describe("SignaturePad", () => {
  it("starts empty, and reports a typed name as SVG", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(signature: Signature | null) => void>();
    render(<SignaturePad onSignatureChange={onChange} />);
    expect(screen.getByRole("img", { name: "Signature, empty" })).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "Type" }));
    await user.type(screen.getByRole("textbox", { name: "Type your name" }), "Sam <Lee>");
    const signature = onChange.mock.lastCall?.[0];
    expect(signature?.kind).toBe("typed");
    expect(signature?.svg).toContain("Sam &#60;Lee&#62;");
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("records drawn strokes, and undoes and clears them", () => {
    const onChange = vi.fn<(signature: Signature | null) => void>();
    render(<SignaturePad onSignatureChange={onChange} />);
    const pad = screen.getByRole("img");
    pad.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 600, height: 200, right: 600, bottom: 200 }) as DOMRect;
    const draw = (from: number) => {
      fireEvent.pointerDown(pad, { button: 0, pointerId: 1, clientX: from, clientY: 100 });
      fireEvent.pointerMove(pad, { pointerId: 1, clientX: from + 40, clientY: 80 });
      fireEvent.pointerMove(pad, { pointerId: 1, clientX: from + 80, clientY: 120 });
      fireEvent.pointerUp(pad, { pointerId: 1 });
    };
    draw(50);
    draw(250);
    expect(screen.getByRole("img", { name: "Signature, drawn" })).toBeInTheDocument();
    const signature = onChange.mock.lastCall?.[0];
    expect(signature?.kind).toBe("drawn");
    expect(signature?.svg.match(/<path /g)).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(onChange.mock.lastCall?.[0]?.svg.match(/<path /g)).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
