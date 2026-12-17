import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyButton } from "./copy-button";
import { applyTone, EmojiPicker, EmojiPickerPopover, insertText } from "./emoji-picker";
import { type CropArea, ImageCropper } from "./image-cropper";
import { type Reaction, Reactions, toggleReaction } from "./reactions";
import { RichTextEditor } from "./rich-text-editor";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("EmojiPicker", () => {
  it("finds emoji by name and picks one", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<EmojiPicker storageKey={null} onSelect={onSelect} />);
    await screen.findByRole("button", { name: "grinning face" });
    await user.type(screen.getByRole("searchbox", { name: "Search emoji" }), "party popper");
    await user.click(await screen.findByRole("button", { name: "party popper" }));
    expect(onSelect).toHaveBeenCalledWith("🎉", expect.objectContaining({ name: "party popper" }));
  });

  it("says when nothing matches, and Enter picks the first result", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<EmojiPicker storageKey={null} onSelect={onSelect} />);
    const search = await screen.findByRole("searchbox");
    await screen.findByRole("button", { name: "grinning face" });
    await user.type(search, "zzzz");
    expect(screen.getByText("No emoji found.")).toBeInTheDocument();
    await user.clear(search);
    await user.type(search, "thumbs up{Enter}");
    expect(onSelect).toHaveBeenCalledWith("👍", expect.anything());
  });

  it("ranks the closest names first", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<EmojiPicker storageKey={null} onSelect={onSelect} />);
    await screen.findByRole("button", { name: "grinning face" });
    await user.type(screen.getByRole("searchbox"), "fire{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith("🔥", expect.anything());
    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "cat{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith("🐈", expect.anything());
  });

  it("applies the chosen skin tone to emoji that take one, and only those", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<EmojiPicker storageKey={null} onSelect={onSelect} />);
    await screen.findByRole("button", { name: "grinning face" });
    await user.click(screen.getByRole("button", { name: "Skin tone: Default" }));
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    await user.type(screen.getByRole("searchbox"), "waving hand");
    await user.click(await screen.findByRole("button", { name: "waving hand" }));
    expect(onSelect).toHaveBeenLastCalledWith("👋🏽", expect.anything());
    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "party popper");
    await user.click(await screen.findByRole("button", { name: "party popper" }));
    expect(onSelect).toHaveBeenLastCalledWith("🎉", expect.anything());
  });

  it("remembers picks under Recently used", async () => {
    const user = userEvent.setup();
    render(<EmojiPicker storageKey={null} />);
    await screen.findByRole("button", { name: "grinning face" });
    expect(screen.queryByRole("region", { name: "Recently used" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "grinning face" }));
    const recent = screen.getByRole("region", { name: "Recently used" });
    expect(within(recent).getByRole("button", { name: "grinning face" })).toBeInTheDocument();
  });

  it("moves through the grid with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<EmojiPicker storageKey={null} columns={8} />);
    await screen.findByRole("button", { name: "grinning face" });
    screen.getByRole("searchbox").focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "grinning face" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "grinning face with big eyes" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });

  it("opens from a button and closes after a pick", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<EmojiPickerPopover storageKey={null} onSelect={onSelect} />);
    await user.click(screen.getByRole("button", { name: "Add emoji" }));
    await user.click(await screen.findByRole("button", { name: "grinning face" }));
    expect(onSelect).toHaveBeenCalledWith("😀", expect.anything());
    await waitFor(() => expect(screen.queryByRole("searchbox")).not.toBeInTheDocument());
  });

  it("spells skin tones as Unicode does", () => {
    expect(applyTone("👍", 0)).toBe("👍");
    expect(applyTone("👍", 1)).toBe("👍🏻");
    // The variation selector gives way to the tone.
    expect(applyTone("🕵️", 5)).toBe("🕵🏿");
  });
});

describe("insertText", () => {
  it("puts text at the caret of a controlled input", async () => {
    function Example() {
      const [value, setValue] = React.useState("Hello world");
      const ref = React.useRef<HTMLInputElement>(null);
      return (
        <>
          <input
            ref={ref}
            aria-label="Message"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <button type="button" onClick={() => insertText(ref.current, " 👋")}>
            Wave
          </button>
          <output>{value}</output>
        </>
      );
    }
    render(<Example />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Message" });
    input.setSelectionRange(5, 5);
    fireEvent.click(screen.getByRole("button", { name: "Wave" }));
    expect(screen.getByRole("status")).toHaveTextContent("Hello 👋 world");
    expect(input.selectionStart).toBe(8);
  });
});

describe("RichTextEditor with emoji", () => {
  it("inserts the emoji picked from the toolbar", async () => {
    const user = userEvent.setup();
    const exec = vi.fn((..._args: unknown[]) => true);
    Object.assign(document, { execCommand: exec });
    render(<RichTextEditor label="Post" toolbar="fixed" actions={["bold", "emoji"]} />);
    await user.click(screen.getByRole("button", { name: "Emoji" }));
    await user.type(await screen.findByRole("searchbox"), "party popper");
    await user.click(await screen.findByRole("button", { name: "party popper" }));
    expect(exec).toHaveBeenCalledWith("insertText", false, "🎉");
    expect(screen.getByRole("textbox", { name: "Post" })).toHaveFocus();
  });
});

describe("CopyButton", () => {
  it("copies its value and says so", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const onCopy = vi.fn();
    render(<CopyButton value="pnpm add eira" label="Copy command" onCopy={onCopy} />);
    const button = screen.getByRole("button", { name: "Copy command" });
    await user.click(button);
    expect(writeText).toHaveBeenCalledWith("pnpm add eira");
    expect(onCopy).toHaveBeenCalledWith("pnpm add eira");
    expect(screen.getByRole("status")).toHaveTextContent("Copied");
    expect(button).toHaveAttribute("data-status", "copied");
  });

  it("copies what a function gives at the moment of copying", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<CopyButton value={async () => "fetched-token"} label="Copy token" showLabel />);
    await user.click(screen.getByRole("button", { name: /Copy token/ }));
    expect(writeText).toHaveBeenCalledWith("fetched-token");
    await screen.findAllByText("Copied");
  });

  it("says when copying fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("Denied"));
    Object.assign(document, { execCommand: () => false });
    const onCopyError = vi.fn();
    render(<CopyButton value="secret" onCopyError={onCopyError} />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(onCopyError).toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Couldn't copy");
  });

  it("goes back to Copy after the timeout", async () => {
    // Real timers: fake ones would also catch Motion's animation frames and stall later tests.
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<CopyButton value="x" timeout={60} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Copy" })).toHaveAttribute("data-status", "copied"),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Copy" })).toHaveAttribute("data-status", "idle"),
    );
  });
});

describe("ImageCropper", () => {
  /** A ResizeObserver that reports one size, as jsdom has no layout. */
  function sized(width: number, height: number) {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private callback: ResizeObserverCallback) {}
        observe(target: Element) {
          this.callback(
            [{ target, contentRect: { width, height } } as unknown as ResizeObserverEntry],
            this as unknown as ResizeObserver,
          );
        }
        unobserve() {}
        disconnect() {}
      },
    );
  }

  function load(image: HTMLImageElement, width: number, height: number) {
    Object.defineProperty(image, "naturalWidth", { value: width });
    Object.defineProperty(image, "naturalHeight", { value: height });
    fireEvent.load(image);
  }

  it("reports the centred square of a wide picture, and enables zoom once loaded", async () => {
    sized(448, 336);
    const onCropChange = vi.fn<(area: CropArea) => void>();
    const { container } = render(
      <ImageCropper src="/photo.jpg" aspect={1} onCropChange={onCropChange} />,
    );
    expect(screen.getByRole("slider", { name: "Zoom" })).toHaveAttribute("data-disabled");
    const image = container.querySelector("img");
    if (!image) throw new Error("No image");
    load(image, 1200, 800);
    await waitFor(
      () =>
        expect(onCropChange).toHaveBeenLastCalledWith({ x: 200, y: 0, width: 800, height: 800 }),
      { timeout: 3000 },
    );
    expect(screen.getByRole("slider", { name: "Zoom" })).not.toHaveAttribute("data-disabled");
  });

  it("zooms with the keyboard and resets with 0", async () => {
    sized(448, 336);
    const onCropChange = vi.fn<(area: CropArea) => void>();
    const { container } = render(<ImageCropper src="/photo.jpg" onCropChange={onCropChange} />);
    const image = container.querySelector("img");
    if (!image) throw new Error("No image");
    load(image, 1200, 800);
    const area = screen.getByRole("group", { name: "Crop picture" });
    fireEvent.keyDown(area, { key: "+" });
    await waitFor(() => expect(onCropChange.mock.lastCall?.[0].width).toBeLessThan(800), {
      timeout: 3000,
    });
    fireEvent.keyDown(area, { key: "0" });
    await waitFor(() => expect(onCropChange.mock.lastCall?.[0].width).toBe(800), {
      timeout: 3000,
    });
  });
});

describe("Reactions", () => {
  const start: Reaction[] = [
    { emoji: "👍", count: 3, reacted: true, name: "thumbs up", people: ["Ana", "Ben"] },
    { emoji: "🎉", count: 1, name: "party popper", people: ["Cam"] },
  ];

  it("toggles a reaction, dropping it at zero", () => {
    expect(toggleReaction(start, "👍")[0]).toMatchObject({ count: 2, reacted: false });
    expect(toggleReaction(start, "🎉")[1]).toMatchObject({ count: 2, reacted: true });
    expect(toggleReaction(toggleReaction(start, "🚀"), "🚀")).toEqual(start);
    expect(toggleReaction(start, "🚀").at(-1)).toMatchObject({ emoji: "🚀", count: 1 });
  });

  it("adds and takes back the person's reaction", async () => {
    const user = userEvent.setup();
    const onReact = vi.fn();
    render(<Reactions defaultValue={start} onReact={onReact} />);
    const party = screen.getByRole("button", { name: "party popper: 1 reaction" });
    expect(party).toHaveAttribute("aria-pressed", "false");
    await user.click(party);
    expect(onReact).toHaveBeenLastCalledWith("🎉", true);
    expect(
      screen.getByRole("button", { name: "party popper: 2 reactions, including yours" }),
    ).toHaveAttribute("aria-pressed", "true");
    await user.click(
      screen.getByRole("button", { name: "thumbs up: 3 reactions, including yours" }),
    );
    expect(onReact).toHaveBeenLastCalledWith("👍", false);
    expect(screen.getByRole("button", { name: "thumbs up: 2 reactions" })).toBeInTheDocument();
  });

  it("adds a new reaction from the quick row", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Reactions defaultValue={start} quick={["❤️", "🚀"]} onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: "Add reaction" }));
    await user.click(await screen.findByRole("button", { name: "React with 🚀" }));
    expect(onValueChange).toHaveBeenLastCalledWith([
      ...start,
      { emoji: "🚀", count: 1, reacted: true, name: undefined },
    ]);
    expect(
      screen.getByRole("button", { name: "🚀: 1 reaction, including yours" }),
    ).toBeInTheDocument();
  });

  it("goes on to the full picker from the quick row", async () => {
    const user = userEvent.setup();
    render(<Reactions quick={["❤️"]} />);
    await user.click(screen.getByRole("button", { name: "Add reaction" }));
    await user.click(await screen.findByRole("button", { name: "More emoji" }));
    await user.click(await screen.findByRole("button", { name: "grinning face" }));
    expect(
      screen.getByRole("button", { name: "grinning face: 1 reaction, including yours" }),
    ).toBeInTheDocument();
  });

  it("says who reacted", async () => {
    const user = userEvent.setup();
    render(<Reactions defaultValue={start} you="Sam" />);
    await user.hover(screen.getByRole("button", { name: /thumbs up/ }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Sam, Ana and Ben reacted with 👍",
    );
  });
});
