import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { type EditorEdge, type EditorNode, NodeEditor } from "@/components/ui/node-editor";

const nodes: EditorNode[] = [
  { id: "form", title: "Form sent", x: 0, y: 0, outputs: [{ id: "out", label: "Answers" }] },
  {
    id: "check",
    title: "Check",
    x: 300,
    y: 0,
    inputs: [{ id: "in", label: "Text" }],
    outputs: [{ id: "ok", label: "Fine" }],
  },
  { id: "mail", title: "Send email", x: 600, y: 0, inputs: [{ id: "in", label: "To" }] },
];
const first: EditorEdge = {
  id: "e1",
  source: "form",
  sourcePort: "out",
  target: "check",
  targetPort: "in",
};
const node = (name: string) => screen.getByRole("group", { name: new RegExp(`^${name}`) });
const port = (title: string, name: RegExp) =>
  within(node(title)).getByRole("button", { name: name });
const at = (clientX: number, clientY: number) => ({ clientX, clientY, button: 0, pointerId: 1 });

describe("NodeEditor", () => {
  it("joins two ports from the keyboard", async () => {
    const onEdgesChange = vi.fn();
    render(
      <NodeEditor defaultNodes={nodes} defaultEdges={[first]} onEdgesChange={onEdgesChange} />,
    );
    port("Check", /Output/).focus();
    await userEvent.keyboard("{Enter}");
    port("Send email", /Input/).focus();
    await userEvent.keyboard("{Enter}");
    expect(onEdgesChange.mock.lastCall?.[0]).toEqual([
      first,
      {
        id: "check.ok-mail.in",
        source: "check",
        sourcePort: "ok",
        target: "mail",
        targetPort: "in",
      },
    ]);
    expect(screen.getByRole("button", { name: "Line from Check to Send email" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Joined Check, Fine to Send email, To.");
  });

  it("puts a new line in place of the old one at an input", async () => {
    const onEdgesChange = vi.fn();
    render(
      <NodeEditor
        defaultNodes={nodes}
        defaultEdges={[{ ...first, id: "e2", target: "mail" }]}
        onEdgesChange={onEdgesChange}
      />,
    );
    await userEvent.click(port("Send email", /Input/));
    await userEvent.click(port("Check", /Output/));
    expect(onEdgesChange.mock.lastCall?.[0]).toHaveLength(1);
    expect(onEdgesChange.mock.lastCall?.[0][0].source).toBe("check");
  });

  it("refuses circles, unless they're allowed", async () => {
    const onEdgesChange = vi.fn();
    const own = (loops: boolean) => (
      <NodeEditor nodes={nodes} edges={[]} loops={loops} onEdgesChange={onEdgesChange} />
    );
    const { rerender } = render(own(false));
    const join = async () => {
      await userEvent.click(port("Check", /Output/));
      await userEvent.click(port("Check", /Input/));
    };
    await join();
    expect(onEdgesChange).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("can't be joined");
    rerender(own(true));
    await join();
    expect(onEdgesChange).toHaveBeenCalledOnce();
  });

  it("asks canConnect", async () => {
    const onEdgesChange = vi.fn();
    render(
      <NodeEditor
        nodes={nodes}
        edges={[]}
        canConnect={() => false}
        onEdgesChange={onEdgesChange}
      />,
    );
    await userEvent.click(port("Form sent", /Output/));
    await userEvent.click(port("Check", /Input/));
    expect(onEdgesChange).not.toHaveBeenCalled();
  });

  it("moves with the arrows, by the grid", async () => {
    const onNodesChange = vi.fn();
    render(<NodeEditor defaultNodes={nodes} snap={20} onNodesChange={onNodesChange} />);
    node("Check").focus();
    await userEvent.keyboard("{ArrowRight}{Shift>}{ArrowDown}{/Shift}");
    expect(onNodesChange.mock.lastCall?.[0][1]).toMatchObject({ x: 320, y: 100 });
  });

  it("drags what's selected, snapped to the grid", () => {
    const onNodesChange = vi.fn();
    render(<NodeEditor defaultNodes={nodes} onNodesChange={onNodesChange} />);
    fireEvent.pointerDown(node("Form sent"), at(10, 10));
    fireEvent.pointerMove(node("Form sent"), at(43, 28));
    fireEvent.pointerUp(node("Form sent"), at(43, 28));
    expect(onNodesChange.mock.lastCall?.[0][0]).toMatchObject({ x: 30, y: 20 });
    expect(onNodesChange.mock.lastCall?.[0][1]).toEqual(nodes[1]);
  });

  it("draws a line by dragging near a port", () => {
    const onEdgesChange = vi.fn();
    render(<NodeEditor defaultNodes={nodes} onEdgesChange={onEdgesChange} />);
    // The view starts 24 pixels in, and the first port is at 60 down.
    const out = port("Form sent", /Output/);
    fireEvent.pointerDown(out, at(224, 84));
    fireEvent.pointerMove(out, at(310, 90));
    fireEvent.pointerUp(out, at(310, 90));
    expect(onEdgesChange.mock.lastCall?.[0][0]).toMatchObject({ source: "form", target: "check" });
  });

  it("removes a node with its lines, and keeps the focus", async () => {
    const onNodesChange = vi.fn();
    const onEdgesChange = vi.fn();
    render(
      <NodeEditor
        defaultNodes={nodes}
        defaultEdges={[first]}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
      />,
    );
    node("Check").focus();
    await userEvent.keyboard("{Enter}{Delete}");
    expect(onNodesChange.mock.lastCall?.[0].map(({ id }: EditorNode) => id)).toEqual([
      "form",
      "mail",
    ]);
    expect(onEdgesChange).toHaveBeenCalledWith([]);
    await waitFor(() => expect(screen.getByRole("group", { name: "Flow" })).toHaveFocus());
  });

  it("leaves typing inside a node alone", async () => {
    const onNodesChange = vi.fn();
    render(
      <NodeEditor
        defaultNodes={nodes}
        onNodesChange={onNodesChange}
        renderNode={({ id }) => id === "mail" && <input aria-label="Subject" />}
      />,
    );
    await userEvent.click(node("Check"));
    await userEvent.type(screen.getByRole("textbox"), "Hi!{Backspace}{ArrowLeft}");
    expect(screen.getByRole("textbox")).toHaveValue("Hi");
    expect(onNodesChange).not.toHaveBeenCalled();
  });

  it("can't be changed when it's read only", async () => {
    const onNodesChange = vi.fn();
    render(<NodeEditor readOnly defaultNodes={nodes} onNodesChange={onNodesChange} />);
    node("Check").focus();
    await userEvent.keyboard("{ArrowRight}{Enter}{Delete}");
    expect(onNodesChange).not.toHaveBeenCalled();
    expect(port("Check", /Input/)).toBeDisabled();
  });
});
