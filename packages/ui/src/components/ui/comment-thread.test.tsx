import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  CommentComposer,
  CommentPin,
  CommentThread,
  type ThreadComment,
} from "@/components/ui/comment-thread";

const ana = { id: "ana", name: "Ana Prata" };
const tom = { id: "tom", name: "Tom Reis" };
const people = [
  { id: "ana", label: "Ana Prata" },
  { id: "tom", label: "Tom Reis" },
];
const comments: ThreadComment[] = [
  { id: "1", author: tom, text: "Is this right, @Ana Prata?", time: "2 hours ago" },
  { id: "2", author: ana, text: "Yes, I checked.", time: "1 hour ago", edited: true },
];
const many = [
  comments[0] as ThreadComment,
  ...Array.from({ length: 6 }, (_, i) => ({ id: `r${i}`, author: tom, text: `Reply ${i}` })),
];

describe("CommentThread", () => {
  it("shows the comments, with mentions picked out", () => {
    render(<CommentThread comments={comments} me={ana} people={people} quote="Under 12" />);
    expect(screen.getByText("@Ana Prata")).toHaveClass("text-primary");
    expect(screen.getByText(/\(edited\)/)).toBeInTheDocument();
    expect(screen.getByText("Under 12")).toBeInTheDocument();
    // Nothing is offered without a handler for it.
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("sends a reply with ⌘Enter, with who it mentions", async () => {
    const onReply = vi.fn();
    render(<CommentThread comments={comments} me={ana} people={people} onReply={onReply} />);
    const box = screen.getByRole("textbox", { name: "Reply" });
    await userEvent.type(box, "Thanks @tom{Enter}");
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    expect(onReply).toHaveBeenCalledWith("Thanks @Tom Reis", [
      { trigger: "@", item: people[1], index: 7 },
    ]);
    await waitFor(() => expect(box).toHaveValue(""));
  });

  it("only lets you change your own", async () => {
    const onEdit = vi.fn();
    render(<CommentThread comments={comments} me={ana} onEdit={onEdit} onDelete={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Your comment" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
    const box = await screen.findByRole("textbox", { name: "Edit your comment" });
    expect(box).toHaveValue("Yes, I checked.");
    await userEvent.type(box, " Twice.");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onEdit).toHaveBeenCalledWith("2", "Yes, I checked. Twice.", []);
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  });

  it("asks before deleting", async () => {
    const onDelete = vi.fn();
    render(<CommentThread comments={comments} me={ana} onDelete={onDelete} />);
    const ask = async () => {
      await userEvent.click(await screen.findByRole("button", { name: "Your comment" }));
      await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
      return within(await screen.findByRole("group", { name: "Delete this comment?" }));
    };
    const first = await ask();
    await waitFor(() => expect(first.getByRole("button", { name: "Keep" })).toHaveFocus());
    await userEvent.click(first.getByRole("button", { name: "Keep" }));
    expect(onDelete).not.toHaveBeenCalled();
    await userEvent.click((await ask()).getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledWith("2");
    expect(screen.getByRole("list")).toHaveFocus();
  });

  it("folds a long thread, and moves the focus to what it brings back", async () => {
    render(<CommentThread comments={many} me={ana} />);
    expect(screen.queryByText("Reply 0")).toBeNull();
    expect(screen.getByText("Reply 5")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show 4 earlier replies" }));
    const back = screen.getByText("Reply 0").closest("li");
    await waitFor(() => expect(back).toHaveFocus());
  });

  it("puts a settled thread away", async () => {
    const onResolvedChange = vi.fn();
    render(
      <CommentThread
        comments={many}
        me={ana}
        resolved
        onReply={() => {}}
        onResolvedChange={onResolvedChange}
      />,
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText(/^6 replies/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Resolved" }));
    expect(onResolvedChange).toHaveBeenCalledWith(false);
  });

  it("passes reactions on", async () => {
    const onReactionsChange = vi.fn();
    render(
      <CommentThread
        comments={[{ id: "1", author: tom, text: "Hi", reactions: [{ emoji: "👍", count: 1 }] }]}
        me={ana}
        onReactionsChange={onReactionsChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /👍|1/ }));
    expect(onReactionsChange).toHaveBeenCalledWith("1", [
      expect.objectContaining({ emoji: "👍", count: 2, reacted: true }),
    ]);
  });
});

describe("CommentComposer", () => {
  it("keeps the text when it isn't saved", async () => {
    const onSend = vi.fn().mockRejectedValueOnce(new Error("offline"));
    render(<CommentComposer onSend={onSend} />);
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "Hello");
    await userEvent.click(screen.getByRole("button", { name: "Comment" }));
    expect(await screen.findByText("That wasn't saved. Try again.")).toBeInTheDocument();
    expect(box).toHaveValue("Hello");
    await userEvent.click(await screen.findByRole("button", { name: "Comment" }));
    await waitFor(() => expect(box).toHaveValue(""));
  });

  it("doesn't send nothing", async () => {
    const onSend = vi.fn();
    render(<CommentComposer onSend={onSend} />);
    await userEvent.type(screen.getByRole("textbox"), "   {Meta>}{Enter}{/Meta}");
    expect(onSend).not.toHaveBeenCalled();
  });
});

it("CommentPin opens its thread", async () => {
  render(
    <CommentPin x={0.5} y={0.5} author={tom} count={2} unread>
      <p>The thread</p>
    </CommentPin>,
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Comment by Tom Reis, 2 comments, unread" }),
  );
  expect(await screen.findByText("The thread")).toBeInTheDocument();
});

it("closes what's open inside a pin before the pin itself", async () => {
  render(
    <CommentPin x={0} y={0} author={tom} defaultOpen>
      <CommentThread comments={comments} me={ana} people={people} onEdit={() => {}} />
    </CommentPin>,
  );
  await userEvent.click(await screen.findByRole("button", { name: "Your comment" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
  await userEvent.type(await screen.findByRole("textbox"), " @t");
  expect(screen.getByRole("listbox")).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  expect(screen.getByRole("textbox")).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  await waitFor(() => expect(screen.getByRole("button", { name: "Your comment" })).toHaveFocus());
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByText("Yes, I checked.")).toBeNull());
});
