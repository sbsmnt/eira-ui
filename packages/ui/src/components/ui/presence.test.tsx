import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PresenceArea,
  PresenceAvatars,
  PresenceFrame,
  type PresencePerson,
  presenceColor,
  TypingIndicator,
} from "@/components/ui/presence";

const people: PresencePerson[] = [
  { id: "ana", name: "Ana Prata", activity: "Editing Pricing" },
  { id: "tom", name: "Tom Reis", idle: true },
  { id: "ines", name: "Inês Luz" },
];

afterEach(() => vi.useRealTimers());

describe("presenceColor", () => {
  it("is always the same for someone, unless they have their own", () => {
    expect(presenceColor({ id: "ana" })).toBe(presenceColor({ id: "ana" }));
    expect(presenceColor({ id: "ana" })).not.toBe(presenceColor({ id: "tom" }));
    expect(presenceColor({ id: "ana", color: "teal" })).toBe("teal");
  });
});

describe("PresenceAvatars", () => {
  it("names people with what they're doing", () => {
    render(<PresenceAvatars people={people} />);
    expect(screen.getByRole("button", { name: "Ana Prata, Editing Pricing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tom Reis, Away" })).toBeInTheDocument();
  });

  it("follows someone, and stops when pressed again", async () => {
    const onFollow = vi.fn();
    const { rerender } = render(<PresenceAvatars people={people} onFollow={onFollow} />);
    await userEvent.click(screen.getByRole("button", { name: /Ana/ }));
    expect(onFollow).toHaveBeenLastCalledWith("ana");
    rerender(<PresenceAvatars people={people} onFollow={onFollow} following="ana" />);
    expect(screen.getByRole("button", { name: /Ana/ })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: /Ana/ }));
    expect(onFollow).toHaveBeenLastCalledWith(null);
  });

  it("puts the rest in a list, but never the person being followed", async () => {
    render(<PresenceAvatars people={people} max={1} following="ines" onFollow={() => {}} />);
    expect(screen.getByRole("button", { name: "Inês Luz" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "2 more" }));
    expect(await screen.findByRole("button", { name: /Tom Reis/ })).toBeInTheDocument();
  });

  it("announces who came and who left", () => {
    const { rerender } = render(<PresenceAvatars people={people.slice(0, 2)} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<PresenceAvatars people={people.slice(1)} />);
    expect(screen.getByRole("status")).toHaveTextContent("Inês Luz joined. Ana Prata left.");
  });
});

describe("PresenceArea", () => {
  it("draws the pointers of people it knows", () => {
    const { container } = render(
      <PresenceArea
        people={people}
        cursors={[
          { id: "ana", x: 0.5, y: 0.5, message: "Here?" },
          { id: "nobody", x: 0, y: 0 },
        ]}
      />,
    );
    expect(container.querySelectorAll("[data-slot=presence-cursor]")).toHaveLength(1);
    expect(screen.getByText("Here?")).toBeInTheDocument();
  });

  it("reports the pointer as a share of the area, not too often, ending on the last place", () => {
    vi.useFakeTimers();
    const onCursorMove = vi.fn();
    const { container } = render(
      <PresenceArea people={people} onCursorMove={onCursorMove} throttle={50} />,
    );
    const area = container.firstElementChild as HTMLElement;
    area.getBoundingClientRect = () => new DOMRect(100, 0, 200, 100);
    for (const clientX of [100, 150, 200]) fireEvent.pointerMove(area, { clientX, clientY: 50 });
    expect(onCursorMove.mock.calls).toEqual([[{ x: 0, y: 0.5 }]]);
    act(() => vi.advanceTimersByTime(50));
    expect(onCursorMove).toHaveBeenLastCalledWith({ x: 0.5, y: 0.5 });
    expect(onCursorMove).toHaveBeenCalledTimes(2);
    fireEvent.pointerLeave(area);
    expect(onCursorMove).toHaveBeenLastCalledWith(null);
  });

  it("frames the area for the person being followed", () => {
    render(<PresenceArea people={people} following="ana" />);
    expect(screen.getByText("Following Ana Prata")).toBeInTheDocument();
  });
});

it("PresenceFrame names whoever is in there", () => {
  const { rerender } = render(<PresenceFrame person={people[0]}>Pricing</PresenceFrame>);
  expect(screen.getByText(/Ana Prata/)).toHaveTextContent("Ana Prata is here");
  rerender(<PresenceFrame>Pricing</PresenceFrame>);
  expect(screen.getByText("Pricing")).toBeInTheDocument();
});

it.each([
  [[], ""],
  [["Ana"], "Ana is typing"],
  [["Ana", "Tom"], "Ana and Tom are typing"],
  [["Ana", "Tom", "Inês"], "Ana, Tom and 1 other are typing"],
  [["Ana", "Tom", "Inês", "Rui"], "Ana, Tom and 2 others are typing"],
])("TypingIndicator with %j", (names, text) => {
  render(<TypingIndicator people={names.map((name) => ({ id: name, name }))} />);
  expect(screen.getByRole("status").textContent).toBe(text);
});
