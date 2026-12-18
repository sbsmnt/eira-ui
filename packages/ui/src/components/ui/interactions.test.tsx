import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfettiButton, confetti } from "./confetti";
import { Gauge } from "./gauge";
import { Kanban, type KanbanColumn } from "./kanban";
import { type Mention, MentionInput, type MentionItem } from "./mention-input";

describe("Gauge", () => {
  it("is a meter with the value, its range and its zone", () => {
    render(
      <Gauge
        label="Response time"
        value={420}
        max={1000}
        zones={[
          { upTo: 300, tone: "good" },
          { upTo: 700, tone: "warn" },
          { upTo: 1000, tone: "bad" },
        ]}
      />,
    );
    const meter = screen.getByRole("meter", { name: "Response time" });
    expect(meter).toHaveAttribute("aria-valuenow", "420");
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "1000");
    expect(meter).toHaveAttribute("aria-valuetext", "420, Warning");
    expect(meter).toHaveAttribute("data-tone", "warn");
  });

  it("keeps the value within range, and formats it", () => {
    render(<Gauge label="Disk" value={1.4} max={1} locale="en-US" format={{ style: "percent" }} />);
    const meter = screen.getByRole("meter", { name: "Disk" });
    expect(meter).toHaveAttribute("aria-valuenow", "1");
    expect(meter).toHaveAttribute("aria-valuetext", "140%");
  });
});

describe("confetti", () => {
  const context = {
    scale: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    globalAlpha: 1,
    fillStyle: "",
  };
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
  });
  afterEach(() => vi.restoreAllMocks());

  it("draws on a canvas over the page that's hidden from screen readers, then removes it", async () => {
    const done = confetti({ count: 6, velocity: 4 });
    const canvas = document.querySelector('canvas[data-slot="confetti"]');
    expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(canvas).toHaveStyle({ position: "fixed", pointerEvents: "none" });
    await done;
    expect(document.querySelector('canvas[data-slot="confetti"]')).not.toBeInTheDocument();
    expect(context.fillStyle).not.toBe("");
  }, 10000);

  it("fires from a button, but not for reduced motion", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { unmount } = render(<ConfettiButton onClick={onClick}>Finish</ConfettiButton>);
    await user.click(screen.getByRole("button", { name: "Finish" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(document.querySelectorAll('canvas[data-slot="confetti"]')).toHaveLength(1);
    unmount();
    for (const canvas of document.querySelectorAll("canvas")) canvas.remove();

    render(
      <MotionConfig reducedMotion="always">
        <ConfettiButton>Quietly</ConfettiButton>
      </MotionConfig>,
    );
    await user.click(screen.getByRole("button", { name: "Quietly" }));
    expect(document.querySelector('canvas[data-slot="confetti"]')).not.toBeInTheDocument();
  });
});

const people: MentionItem[] = [
  { id: "1", label: "Ana Silva", description: "Design" },
  { id: "2", label: "Ben Ito", description: "Engineering" },
  { id: "3", label: "Andre Moss", description: "Support" },
];
const topics: MentionItem[] = [{ id: "t1", label: "launch" }];

function Comment({ onMentions }: { onMentions?: (mentions: Mention[]) => void }) {
  const [text, setText] = useState("");
  return (
    <MentionInput
      aria-label="Comment"
      value={text}
      sources={{ "@": people, "#": topics }}
      onValueChange={(next, mentions) => {
        setText(next);
        onMentions?.(mentions);
      }}
    />
  );
}

describe("MentionInput", () => {
  it("suggests matches after a trigger, and inserts the chosen one", async () => {
    const user = userEvent.setup();
    const onMentions = vi.fn();
    render(<Comment onMentions={onMentions} />);
    const field = screen.getByRole("textbox", { name: "Comment" });
    await user.type(field, "Thanks @an");
    const list = screen.getByRole("listbox");
    expect(
      within(list)
        .getAllByRole("option")
        .map((option) => option.querySelector(".truncate")?.textContent),
    ).toEqual(["Ana Silva", "Andre Moss"]);
    expect(field).toHaveAttribute(
      "aria-activedescendant",
      within(list).getAllByRole("option")[0]?.id,
    );
    expect(screen.getByRole("status")).toHaveTextContent("2 suggestions");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(field).toHaveValue("Thanks @Andre Moss ");
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    expect(onMentions).toHaveBeenLastCalledWith([{ trigger: "@", item: people[2], index: 7 }]);
    expect(document.querySelector('[data-slot="mention"]')).toHaveTextContent("@Andre Moss");
  });

  it("takes other triggers, and closes on Escape", async () => {
    const user = userEvent.setup();
    render(<Comment />);
    const field = screen.getByRole("textbox");
    await user.type(field, "#la");
    expect(screen.getByRole("option", { name: /launch/ })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    expect(field).not.toHaveAttribute("aria-activedescendant");
  });

  it("doesn't trigger in the middle of a word, like an email", async () => {
    const user = userEvent.setup();
    render(<Comment />);
    await user.type(screen.getByRole("textbox"), "mail ana@an");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});

type Task = { id: string; title: string };
const board: KanbanColumn<Task>[] = [
  {
    id: "todo",
    title: "To do",
    items: [
      { id: "a", title: "Plan sprint" },
      { id: "b", title: "Fix login" },
    ],
  },
  { id: "doing", title: "Doing", items: [{ id: "c", title: "Write docs" }] },
  { id: "done", title: "Done", items: [] },
];

function Board({
  onMove,
  onOpen,
}: {
  onMove?: (move: unknown) => void;
  onOpen?: (task: Task) => void;
}) {
  const [columns, setColumns] = useState(board);
  return (
    <Kanban
      aria-label="Sprint"
      columns={columns}
      onColumnsChange={setColumns}
      getKey={(task) => task.id}
      getLabel={(task) => task.title}
      renderCard={(task) => task.title}
      onCardMove={onMove}
      onCardClick={onOpen}
    />
  );
}

const cardsIn = (column: string) =>
  within(screen.getByRole("list", { name: column }))
    .queryAllByRole("button")
    .map((card) => card.textContent);

describe("Kanban", () => {
  it("is a labelled board of labelled columns of cards", () => {
    render(<Board />);
    expect(screen.getByRole("region", { name: "Sprint" })).toBeInTheDocument();
    expect(cardsIn("To do")).toEqual(["Plan sprint", "Fix login"]);
    expect(cardsIn("Done")).toEqual([]);
    expect(screen.getByRole("button", { name: "Plan sprint" })).toHaveAccessibleDescription(
      /Press Space to pick up/,
    );
  });

  it("opens a card with a press or Enter, while Space still picks it up", async () => {
    const onOpen = vi.fn();
    render(<Board onOpen={onOpen} />);
    const card = screen.getByRole("button", { name: "Fix login" });
    await userEvent.click(card);
    await userEvent.keyboard("{Enter}");
    expect(onOpen.mock.calls).toEqual([
      [{ id: "b", title: "Fix login" }],
      [{ id: "b", title: "Fix login" }],
    ]);
    await userEvent.keyboard(" ");
    expect(card).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{Enter}");
    expect(card).toHaveAttribute("aria-pressed", "false");
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it("doesn't open a card that was dragged, until it's pressed again", async () => {
    const onOpen = vi.fn();
    render(<Board onOpen={onOpen} />);
    const card = screen.getByRole("button", { name: "Fix login" });
    fireEvent.pointerDown(card, { button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { clientX: 40, clientY: 0 });
    fireEvent.pointerUp(window);
    fireEvent.click(card);
    expect(onOpen).not.toHaveBeenCalled();
    await new Promise((resolve) => setTimeout(resolve));
    fireEvent.click(card);
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("moves a card between columns from the keyboard and reports the move", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    screen.getByRole("button", { name: "Fix login" }).focus();
    await user.keyboard(" ");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Fix login picked up, in To do, position 2 of 2",
    );
    await user.keyboard("{ArrowRight}");
    expect(cardsIn("Doing")).toEqual(["Write docs", "Fix login"]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Fix login moved in Doing, position 2 of 2",
    );
    expect(screen.getByRole("button", { name: "Fix login" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(cardsIn("Done")).toEqual(["Fix login"]);
    await user.keyboard("{ArrowUp}{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Fix login dropped in Done, position 1 of 1",
    );
    expect(onMove).toHaveBeenCalledWith({
      item: board[0]?.items[1],
      from: "todo",
      to: "done",
      index: 0,
    });
  });

  it("puts the card back on Escape", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    screen.getByRole("button", { name: "Plan sprint" }).focus();
    await user.keyboard(" {ArrowDown}{ArrowRight}");
    expect(cardsIn("Doing")).toEqual(["Write docs", "Plan sprint"]);
    await user.keyboard("{Escape}");
    expect(cardsIn("To do")).toEqual(["Plan sprint", "Fix login"]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Cancelled. Plan sprint is back in To do, position 1 of 2",
    );
    expect(onMove).not.toHaveBeenCalled();
  });
});
