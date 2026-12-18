import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  ChatBranchPicker,
  ChatEditAction,
  ChatMarkdown,
  ChatMessage,
  ChatMessageActions,
  ChatMessageContent,
  ChatSources,
  ChatThread,
  parseBlocks,
} from "./chat-thread";

const sources = [
  { title: "Debouncing explained", url: "https://www.example.com/debounce" },
  { title: "Timers in the browser", url: "https://docs.example.org/timers" },
  { title: "Input events", url: "https://example.net/input" },
  { title: "React state", url: "https://example.dev/state" },
];

describe("parseBlocks", () => {
  it("splits Markdown into headings, lists, quotes, code and paragraphs", () => {
    const blocks = parseBlocks(
      [
        "## Steps",
        "",
        "1. Wait",
        "2. Search",
        "",
        "- one",
        "- two",
        "  still two",
        "",
        "> A quote",
        "",
        "```ts",
        "const a = 1;",
        "```",
        "",
        "---",
        "Plain text",
        "on two lines",
      ].join("\n"),
    );
    expect(blocks.map((block) => block.type)).toEqual([
      "h",
      "ol",
      "ul",
      "quote",
      "code",
      "hr",
      "p",
    ]);
    expect(blocks[2]).toEqual({ type: "ul", items: ["one", "two still two"] });
    expect(blocks[4]).toEqual({ type: "code", lang: "ts", code: "const a = 1;", open: false });
    expect(blocks[6]).toEqual({ type: "p", text: "Plain text\non two lines" });
  });

  it("runs an unclosed code fence to the end", () => {
    expect(parseBlocks("```js\nlet x")).toEqual([
      { type: "code", lang: "js", code: "let x", open: true },
    ]);
  });
});

describe("ChatMarkdown", () => {
  it("renders inline formatting, safe links and inline code", () => {
    render(
      <ChatMarkdown>
        {
          "Use **bold**, *italic*, `code` and [a link](https://example.com), but not [this](javascript:alert(1))."
        }
      </ChatMarkdown>,
    );
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getByText("italic").tagName).toBe("EM");
    expect(screen.getByText("code").tagName).toBe("CODE");
    expect(screen.getByRole("link", { name: "a link" })).toHaveAttribute(
      "href",
      "https://example.com",
    );
    expect(screen.queryByRole("link", { name: "this" })).toBeNull();
    expect(screen.getByText(/but not this/)).toBeInTheDocument();
  });

  it("leaves snake_case words alone", () => {
    render(<ChatMarkdown>{"Set max_retry_count to 3."}</ChatMarkdown>);
    expect(document.querySelector("em")).toBeNull();
    expect(screen.getByText("Set max_retry_count to 3.")).toBeInTheDocument();
  });

  it("turns [n] markers into links to their sources", () => {
    render(<ChatMarkdown sources={sources}>{"Debounce the input [1][2]. Not [9]."}</ChatMarkdown>);
    const first = screen.getByRole("link", { name: "Source 1: Debouncing explained" });
    expect(first).toHaveAttribute("href", sources[0]?.url);
    expect(
      screen.getByRole("link", { name: "Source 2: Timers in the browser" }),
    ).toBeInTheDocument();
    // There's no ninth source, so the marker stays as text.
    expect(screen.getByText(/Not \[9\]/)).toBeInTheDocument();
  });

  it("shows a code block with a copy button", () => {
    render(<ChatMarkdown>{"```ts\nconst a = 1;\n```"}</ChatMarkdown>);
    expect(screen.getByText("const a = 1;")).toBeInTheDocument();
    expect(screen.getByText("ts")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy code" })).toBeInTheDocument();
  });

  it("can draw code blocks with a renderer of your own", () => {
    render(
      <ChatMarkdown
        renderCode={({ code, lang }) => <pre data-testid="custom">{`${lang}:${code}`}</pre>}
      >
        {"```py\nprint(1)\n```"}
      </ChatMarkdown>,
    );
    expect(screen.getByTestId("custom")).toHaveTextContent("py:print(1)");
  });

  it("hides a half-typed marker and shows a caret while streaming", () => {
    const { rerender } = render(<ChatMarkdown streaming>{"Almost **there"}</ChatMarkdown>);
    expect(screen.getByText(/Almost/).closest("p")).toHaveTextContent("Almost there");
    expect(screen.getByText("there").closest("strong")).not.toBeNull();
    expect(document.querySelector("[data-slot=chat-caret]")).not.toBeNull();
    rerender(<ChatMarkdown streaming>{"Almost **there"}</ChatMarkdown>);
    rerender(<ChatMarkdown>{"Almost **there**"}</ChatMarkdown>);
    expect(screen.getByText("there").tagName).toBe("STRONG");
    expect(document.querySelector("[data-slot=chat-caret]")).toBeNull();
  });

  it("keeps words already shown when more text streams in", () => {
    const { rerender } = render(<ChatMarkdown streaming>{"One two"}</ChatMarkdown>);
    const first = screen.getByText("One");
    rerender(<ChatMarkdown streaming>{"One two three"}</ChatMarkdown>);
    expect(screen.getByText("One")).toBe(first);
    expect(screen.getByText("three")).toBeInTheDocument();
  });
});

describe("ChatSources", () => {
  it("shows the first few sources and the rest on request", async () => {
    const user = userEvent.setup();
    render(<ChatSources sources={sources} />);
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.getByText("example.com")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "+1 more" }));
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Show fewer" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});

describe("ChatMessage", () => {
  it("edits a user message and sends the new text", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(
      <ChatMessage from="user" onEdit={onEdit}>
        <ChatMessageContent>Hello there</ChatMessageContent>
        <ChatMessageActions>
          <ChatEditAction />
        </ChatMessageActions>
      </ChatMessage>,
    );
    await user.click(screen.getByRole("button", { name: "Edit" }));
    const field = screen.getByRole("textbox", { name: "Edit message" });
    expect(field).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    await user.type(field, ", friend{Enter}");
    expect(onEdit).toHaveBeenCalledWith("Hello there, friend");
    expect(screen.getByText("Hello there")).toBeInTheDocument();
  });

  it("cancels an edit with Escape without sending", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(
      <ChatMessage from="user" onEdit={onEdit}>
        <ChatMessageContent>Hello</ChatMessageContent>
        <ChatMessageActions>
          <ChatEditAction />
        </ChatMessageActions>
      </ChatMessage>,
    );
    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.type(screen.getByRole("textbox"), " world{Escape}");
    expect(onEdit).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit" })).toHaveFocus());
  });

  it("has no edit button without onEdit", () => {
    render(
      <ChatMessage from="user">
        <ChatMessageContent>Hello</ChatMessageContent>
        <ChatMessageActions>
          <ChatEditAction />
        </ChatMessageActions>
      </ChatMessage>,
    );
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });
});

describe("ChatBranchPicker", () => {
  it("steps between answers and stops at either end", async () => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    const { rerender } = render(
      <ChatBranchPicker index={0} count={3} onIndexChange={onIndexChange} />,
    );
    expect(screen.getByRole("group", { name: "Response 1 of 3" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous response" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Next response" }));
    expect(onIndexChange).toHaveBeenCalledWith(1);
    rerender(<ChatBranchPicker index={2} count={3} onIndexChange={onIndexChange} />);
    expect(screen.getByRole("button", { name: "Next response" })).toBeDisabled();
  });

  it("hides itself with a single answer", () => {
    render(<ChatBranchPicker index={0} count={1} onIndexChange={() => {}} />);
    expect(screen.queryByRole("group")).toBeNull();
  });
});

describe("ChatThread", () => {
  it("is a log that's busy while a reply streams in", () => {
    const { rerender } = render(
      <ChatThread busy>
        <ChatMessage>
          <ChatMarkdown streaming>Hi</ChatMarkdown>
        </ChatMessage>
      </ChatThread>,
    );
    expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "true");
    rerender(
      <ChatThread>
        <ChatMessage>
          <ChatMarkdown>Hi</ChatMarkdown>
        </ChatMessage>
      </ChatThread>,
    );
    expect(screen.getByRole("log")).not.toHaveAttribute("aria-busy");
  });

  it("offers a jump to the latest message once scrolled up", async () => {
    const user = userEvent.setup();
    render(
      <ChatThread>
        <ChatMessage>
          <ChatMarkdown>Hi</ChatMarkdown>
        </ChatMessage>
      </ChatThread>,
    );
    const viewport = document.querySelector("[data-slot=chat-thread-viewport]") as HTMLElement;
    Object.defineProperties(viewport, {
      scrollHeight: { configurable: true, value: 1000 },
      clientHeight: { configurable: true, value: 300 },
    });
    const scrollTo = vi.fn();
    viewport.scrollTo = scrollTo;
    expect(screen.queryByRole("button", { name: "Jump to the latest message" })).toBeNull();

    viewport.scrollTop = 200;
    viewport.dispatchEvent(new Event("scroll"));
    const jump = await screen.findByRole("button", { name: "Jump to the latest message" });
    await user.click(jump);
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 1000 }));

    viewport.scrollTop = 700;
    viewport.dispatchEvent(new Event("scroll"));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Jump to the latest message" })).toBeNull(),
    );
  });
});
