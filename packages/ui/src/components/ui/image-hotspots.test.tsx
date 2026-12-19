import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImageHotspots, type ImageHotspotsProps } from "@/components/ui/image-hotspots";

const spots = [
  { id: "sofa", x: 40, y: 60, title: "Sofa", content: "Wool" },
  { id: "lamp", x: 80, y: 30, title: "Lamp", content: "Brass" },
];

const show = (props: Partial<ImageHotspotsProps> = {}) =>
  render(
    <ImageHotspots
      src="/room.svg"
      alt="A room"
      width={160}
      height={100}
      spots={spots}
      {...props}
    />,
  );

const measure = () =>
  vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue(new DOMRect(0, 0, 200, 100));

describe("ImageHotspots", () => {
  // jsdom only captures real pointers.
  beforeEach(() => {
    vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens a spot's card, and Escape goes back to the spot", async () => {
    show();
    const sofa = screen.getByRole("button", { name: "Sofa" });
    await userEvent.click(sofa);
    expect(screen.getByRole("dialog", { name: "Sofa" })).toHaveTextContent("Wool");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(sofa).toHaveFocus());
    expect(sofa).toHaveAttribute("aria-expanded", "false");
  });

  it("goes straight from one spot to another", async () => {
    const onSelectedChange = vi.fn();
    show({ onSelectedChange });
    await userEvent.click(screen.getByRole("button", { name: "Sofa" }));
    await userEvent.click(screen.getByRole("button", { name: "Lamp" }));
    expect(onSelectedChange.mock.calls).toEqual([["sofa"], ["lamp"]]);
    expect(screen.getByRole("dialog", { name: "Lamp" })).toBeInTheDocument();
  });

  it("steps through them, round and round", async () => {
    show({ steps: true, defaultSelected: "sofa" });
    expect(screen.getByText("1 of 2")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("dialog", { name: "Lamp" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("dialog", { name: "Sofa" })).toBeInTheDocument();
  });

  it("adds one where the picture is pressed, but not when that only closes a card", async () => {
    const rect = measure();
    const onAdd = vi.fn();
    show({ onAdd });
    const picture = screen.getByRole("img", { name: "A room" });
    fireEvent.pointerDown(picture);
    fireEvent.click(picture, { clientX: 50, clientY: 50 });
    expect(onAdd).toHaveBeenCalledExactlyOnceWith({ x: 25, y: 50 });
    await userEvent.click(screen.getByRole("button", { name: "Sofa" }));
    await userEvent.click(picture);
    expect(onAdd).toHaveBeenCalledTimes(1);
    rect.mockRestore();
  });

  it("moves one with the arrow keys, only when it may", () => {
    const onMove = vi.fn();
    const { unmount } = show({ onMove });
    fireEvent.keyDown(screen.getByRole("button", { name: "Sofa" }), { key: "ArrowLeft" });
    expect(onMove).toHaveBeenCalledWith("sofa", { x: 39, y: 60 });
    unmount();
    show();
    expect(
      fireEvent.keyDown(screen.getByRole("button", { name: "Sofa" }), { key: "ArrowLeft" }),
    ).toBe(true);
  });

  it("moves one by dragging, without opening it", () => {
    const rect = measure();
    const onMove = vi.fn();
    show({ onMove });
    const sofa = screen.getByRole("button", { name: "Sofa" });
    fireEvent.pointerDown(sofa, { button: 0, clientX: 80, clientY: 60 });
    fireEvent.pointerMove(sofa, { clientX: 100, clientY: 50 });
    fireEvent.pointerUp(sofa);
    fireEvent.click(sofa, { detail: 1 });
    expect(onMove).toHaveBeenCalledExactlyOnceWith("sofa", { x: 50, y: 50 });
    expect(sofa).toHaveAttribute("aria-expanded", "false");
    fireEvent.pointerMove(sofa, { clientX: 20, clientY: 20 });
    expect(onMove).toHaveBeenCalledTimes(1);
    rect.mockRestore();
  });

  it("lists them in a legend", async () => {
    show({ legend: true });
    const [, inList] = screen.getAllByRole("button", { name: /Lamp/ });
    await userEvent.click(inList as HTMLElement);
    expect(screen.getByRole("dialog", { name: "Lamp" })).toBeInTheDocument();
  });
});
