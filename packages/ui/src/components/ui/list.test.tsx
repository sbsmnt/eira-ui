import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { List, ListFeed, ListItem } from "@/components/ui/list";

const items = (names: string[]) => names.map((name) => <ListItem key={name}>{name}</ListItem>);
const shown = () => screen.getAllByRole("listitem").map((item) => item.textContent);
const later = (ms: number) => new Promise((done) => setTimeout(done, ms));

afterEach(() => vi.restoreAllMocks());

describe("List", () => {
  it("lets a removed item leave before it goes", async () => {
    const { rerender } = render(<List>{items(["a", "b"])}</List>);
    rerender(<List>{items(["a"])}</List>);
    expect(shown()).toEqual(["a", "b"]);
    await waitFor(() => expect(shown()).toEqual(["a"]));
  });
});

describe("ListFeed", () => {
  it("brings another to the top as the oldest leaves, round and round", async () => {
    render(
      <ListFeed max={2} interval={0.4}>
        {items(["a", "b", "c"])}
      </ListFeed>,
    );
    expect(shown()).toEqual(["a", "b"]);
    await waitFor(() => expect(shown()).toEqual(["c", "a"]), { timeout: 3000, interval: 10 });
    await waitFor(() => expect(shown()).toEqual(["b", "c"]), { timeout: 3000, interval: 10 });
  });

  it("stays still when they all fit, when paused and with reduced motion", async () => {
    render(
      <>
        <ListFeed max={2} interval={0.02}>
          {items(["a", "b"])}
        </ListFeed>
        <ListFeed max={1} interval={0.02} paused>
          {items(["c", "d"])}
        </ListFeed>
        <MotionConfig reducedMotion="always">
          <ListFeed max={1} interval={0.02}>
            {items(["e", "f"])}
          </ListFeed>
        </MotionConfig>
      </>,
    );
    await later(120);
    expect(shown()).toEqual(["a", "b", "c", "e"]);
  });

  it("waits while the pointer is over it, or the tab is hidden", async () => {
    render(
      <ListFeed max={1} interval={0.02}>
        {items(["a", "b"])}
      </ListFeed>,
    );
    fireEvent.pointerEnter(screen.getByRole("list"), { pointerType: "mouse" });
    await later(120);
    expect(shown()).toEqual(["a"]);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent.pointerLeave(screen.getByRole("list"));
    await later(120);
    expect(shown()).toEqual(["a"]);
    hidden.mockRestore();
    await waitFor(() => expect(shown()).toContain("b"));
  });
});
