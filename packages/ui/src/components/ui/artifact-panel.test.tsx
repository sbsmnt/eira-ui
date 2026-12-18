import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  type Artifact,
  ArtifactCard,
  ArtifactFrame,
  ArtifactMain,
  ArtifactPanel,
  ArtifactWorkspace,
  type ArtifactWorkspaceProps,
} from "@/components/ui/artifact-panel";

const timer: Artifact = {
  id: "timer",
  title: "Timer",
  description: "Web page",
  filename: "timer.html",
  versions: [
    { code: "first code", preview: <p>First look</p> },
    { code: "second code", preview: <p>Second look</p> },
  ],
};

beforeAll(() => {
  Element.prototype.setPointerCapture = vi.fn();
});
afterEach(() => {
  vi.restoreAllMocks();
});

function Example(props: Partial<ArtifactWorkspaceProps>) {
  return (
    <ArtifactWorkspace artifacts={[timer]} {...props}>
      <ArtifactMain>
        <ArtifactCard artifact="timer" version={1} />
        <ArtifactCard artifact="timer" />
      </ArtifactMain>
      <ArtifactPanel />
    </ArtifactWorkspace>
  );
}
const panel = () => screen.queryByRole("complementary", { name: "Timer" });
const cards = () =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=artifact-card]")] as [
    HTMLElement,
    HTMLElement,
  ];
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

describe("ArtifactPanel", () => {
  it("opens from a card with the focus, and gives it back on Escape", async () => {
    const onActiveChange = vi.fn();
    render(<Example onActiveChange={onActiveChange} />);
    expect(panel()).not.toBeInTheDocument();
    await userEvent.click(cards()[1]);
    expect(panel()).toHaveFocus();
    expect(screen.getByText("Second look")).toBeInTheDocument();
    expect(cards()[1]).toHaveAttribute("aria-expanded", "true");
    expect(cards()[0]).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{Escape}");
    expect(cards()[1]).toHaveFocus();
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(onActiveChange.mock.calls).toEqual([["timer"], [null]]);
  });

  it("gives the focus to the latest card when the app opened it", async () => {
    render(<Example defaultActive="timer" />);
    expect(document.body).toHaveFocus();
    await press("Close");
    expect(cards()[1]).toHaveFocus();
  });

  it("switches between the preview and the code, keeping the preview in place", async () => {
    render(<Example defaultActive="timer" />);
    const look = screen.getByText("Second look");
    await userEvent.click(screen.getByRole("tab", { name: "Code" }));
    expect(screen.getByText("second code")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Preview" }));
    expect(screen.getByText("Second look")).toBe(look);
  });

  it("goes back through versions and restores one", async () => {
    const onRestore = vi.fn();
    render(<Example defaultActive="timer" onRestore={onRestore} />);
    expect(screen.getByRole("button", { name: "Newer version" })).toBeDisabled();
    await press("Older version");
    expect(screen.getByText("First look")).toBeInTheDocument();
    expect(cards()[0]).toHaveAttribute("aria-expanded", "true");
    await press("Restore");
    expect(onRestore).toHaveBeenCalledWith(timer, 1);
    expect(screen.getByText("Second look")).toBeInTheDocument();
  });

  it("opens the version its card is for, until a new one arrives", async () => {
    const { rerender } = render(<Example />);
    await userEvent.click(cards()[0]);
    expect(screen.getByText("First look")).toBeInTheDocument();
    const more = { ...timer, versions: [...timer.versions, { preview: <p>Third look</p> }] };
    rerender(<Example artifacts={[more]} />);
    expect(screen.getByText("Third look")).toBeInTheDocument();
  });

  it("shows the code while it's written, then turns to the preview", () => {
    const writing = (code: string): Artifact => ({
      ...timer,
      streaming: true,
      versions: [{ code, preview: <p>Half a look</p> }],
    });
    const { rerender } = render(<Example artifacts={[writing("one")]} active="timer" />);
    expect(screen.getByRole("tab", { name: "Code" })).toHaveAttribute("aria-selected", "true");
    rerender(<Example artifacts={[writing("one\ntwo")]} active="timer" />);
    expect(cards()[1]).toHaveTextContent("Writing… 2 lines");
    expect(screen.getByText("Writing Timer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download" })).toBeDisabled();
    rerender(<Example active="timer" />);
    expect(screen.getByRole("tab", { name: "Preview" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Timer is ready")).toBeInTheDocument();
  });

  it("only offers what there is", () => {
    const { rerender } = render(
      <Example
        artifacts={[{ id: "timer", title: "Timer", versions: [{ code: "x" }] }]}
        active="timer"
      />,
    );
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Download" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Version" })).not.toBeInTheDocument();
    rerender(<Example artifacts={[]} active="timer" />);
    expect(cards()).toHaveLength(0);
  });

  it("resizes from the keyboard and by dragging, within limits", () => {
    render(<Example defaultActive="timer" defaultSize={50} />);
    const handle = screen.getByRole("separator", { name: "Resize the panel" });
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(handle).toHaveAttribute("aria-valuenow", "55");
    fireEvent.keyDown(handle, { key: "End" });
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(handle).toHaveAttribute("aria-valuenow", "75");
    const root = document.querySelector("[data-slot=artifact-workspace]") as HTMLElement;
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue({
      right: 1000,
      width: 1000,
    } as DOMRect);
    fireEvent.pointerDown(handle, { button: 0, clientX: 0 });
    fireEvent.pointerMove(handle, { clientX: 600 });
    expect(handle).toHaveAttribute("aria-valuenow", "40");
    fireEvent.pointerUp(handle);
    fireEvent.pointerMove(handle, { clientX: 500 });
    expect(handle).toHaveAttribute("aria-valuenow", "40");
    fireEvent.doubleClick(handle);
    expect(handle).toHaveAttribute("aria-valuenow", "50");
  });

  it("fills the space, and Escape steps back before it closes", async () => {
    render(<Example defaultActive="timer" />);
    await press("Fill the space");
    expect(document.querySelector("[data-slot=artifact-main]")).toHaveAttribute("inert");
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(document.querySelector("[data-slot=artifact-main]")).not.toHaveAttribute("inert");
    expect(panel()).toBeInTheDocument();
  });

  it("covers the chat where there's no room for both", () => {
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(400);
    render(<Example defaultActive="timer" />);
    expect(document.querySelector("[data-slot=artifact-main]")).toHaveAttribute("inert");
    expect(screen.queryByRole("button", { name: "Fill the space" })).not.toBeInTheDocument();
  });

  it("saves the code under its file name", async () => {
    const createObjectURL = vi.fn(() => "blob:x");
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    let name = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      name = this.download;
    });
    render(<Example defaultActive="timer" />);
    await press("Download");
    expect(name).toBe("timer.html");
    expect(createObjectURL).toHaveBeenCalled();
  });

  it("leaves out the toolbar when there would be nothing in it", () => {
    const bar = () => document.querySelector("[data-slot=artifact-toolbar]");
    const { rerender } = render(<Example defaultActive="timer" />);
    expect(bar()).not.toHaveAttribute("data-empty");
    rerender(<Example artifacts={[{ ...timer, versions: [{ preview: <p>Only look</p> }] }]} />);
    expect(bar()).toHaveAttribute("data-empty");
  });
});

describe("ArtifactFrame", () => {
  it("keeps the page shut away, whatever it's given", () => {
    const loose = { sandbox: "allow-scripts allow-same-origin" };
    render(<ArtifactFrame html="<p>Hi</p>" title="Page" {...loose} />);
    const frame = screen.getByTitle("Page");
    expect(frame).toHaveAttribute("sandbox", "allow-scripts");
    expect(frame).toHaveAttribute("srcdoc", "<p>Hi</p>");
  });
});
