"use client";

import {
  ChatAction,
  ChatBranchPicker,
  ChatEditAction,
  ChatMarkdown,
  ChatMessage,
  ChatMessageActions,
  ChatMessageContent,
  type ChatSource,
  ChatSources,
  ChatThread,
  useChatThread,
} from "@eira/ui/components/chat-thread";
import { CodeBlock } from "@eira/ui/components/code-block";
import { CopyButton } from "@eira/ui/components/copy-button";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@eira/ui/components/prompt-input";
import { Play, RotateCcw, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

const sources: ChatSource[] = [
  {
    title: "Debouncing and throttling, explained with examples",
    url: "https://guides.example.com/debounce-throttle",
    description: "Why waiting for a pause beats reacting to every keystroke.",
  },
  {
    title: "Cleaning up effects",
    url: "https://docs.example.org/effects/cleanup",
    description: "Return a function from an effect to cancel timers and requests.",
  },
  {
    title: "AbortController and fetch",
    url: "https://web.example.net/abort-controller",
    description: "Cancel requests that are no longer needed.",
  },
  {
    title: "Measuring input latency",
    url: "https://perf.example.dev/input-latency",
  },
];

const firstAnswer = `Wait for the person to **pause typing** before you search, rather than searching on every keystroke [1].

1. Keep what they type in state, so the field stays instant.
2. Copy it to a *debounced* value after 300 ms without a change.
3. Search with the debounced value, and cancel the timer when the effect re-runs [2].

\`\`\`tsx
function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
\`\`\`

Pair it with an \`AbortController\`, so a slow, older request can't overwrite a newer one [3].`;

const retryAnswer = `Two things make a search box feel fast:

- **Debounce the request**, not the field. Typing should never lag; only the search waits for a pause of around 300 ms [1].
- **Cancel stale requests.** Abort the previous \`fetch\` when a new one starts, so results always match what's in the box [3].

If the list itself is slow to render, \`useDeferredValue\` lets React keep the field responsive while it catches up.`;

function genericAnswer(prompt: string) {
  return `Good question. Here's how I'd approach *${prompt.replace(/[*_`[\]]/g, "")}*:

- Start with the smallest version that works, and try it with real data.
- Note what feels slow or confusing, then fix that first.
- Keep the change easy to undo until you're sure.

Want me to go into any of these in more detail?`;
}

/** Reveals text a few characters at a time, like a model streaming a reply. */
function useStream(onDone: () => void) {
  const [state, setState] = useState<{ full: string; shown: number } | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!state) return;
    if (state.shown >= state.full.length) {
      setState(null);
      done.current();
      return;
    }
    const id = setTimeout(
      () =>
        setState((current) =>
          current ? { ...current, shown: current.shown + 2 + Math.floor(Math.random() * 5) } : null,
        ),
      28,
    );
    return () => clearTimeout(id);
  }, [state]);

  return {
    text: state ? state.full.slice(0, state.shown) : null,
    start: (full: string) => setState({ full, shown: 0 }),
    stop: () => {
      const partial = state ? state.full.slice(0, state.shown) : "";
      setState(null);
      return partial;
    },
  };
}

type Turn = {
  id: number;
  prompt: string;
  answers: string[];
  shown: number;
  sources: ChatSource[];
  vote?: "up" | "down";
};

function Avatar() {
  return (
    <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
      <Sparkles className="size-4" aria-hidden="true" />
    </span>
  );
}

/** Scrolls the thread to the bottom whenever a new turn starts. */
function FollowNewTurns({ count }: { count: number }) {
  const { scrollToBottom } = useChatThread();
  const previous = useRef(count);
  useEffect(() => {
    if (count > previous.current) scrollToBottom();
    previous.current = count;
  }, [count, scrollToBottom]);
  return null;
}

function Conversation() {
  const [turns, setTurns] = useState<Turn[]>([
    {
      id: 0,
      prompt: "How should I debounce a search box in React?",
      answers: [firstAnswer],
      shown: 0,
      sources,
    },
  ]);
  const [text, setText] = useState("");
  const [streamingTurn, setStreamingTurn] = useState<number | null>(null);
  const nextId = useRef(1);
  const stream = useStream(() => setStreamingTurn(null));

  const update = (id: number, change: (turn: Turn) => Turn) =>
    setTurns((current) => current.map((turn) => (turn.id === id ? change(turn) : turn)));

  const answerFor = (turn: Turn, prompt: string, retry = false) => {
    if (turn.id === 0) return retry ? retryAnswer : firstAnswer;
    return genericAnswer(prompt);
  };

  const respond = (id: number, answer: string) => {
    setStreamingTurn(id);
    stream.start(answer);
  };

  const send = (prompt: string) => {
    const id = nextId.current++;
    const answer = genericAnswer(prompt);
    setTurns((current) => [...current, { id, prompt, answers: [answer], shown: 0, sources: [] }]);
    respond(id, answer);
  };

  const retry = (turn: Turn) => {
    const answer = answerFor(turn, turn.prompt, turn.answers.length % 2 === 1);
    update(turn.id, (t) => ({ ...t, answers: [...t.answers, answer], shown: t.answers.length }));
    respond(turn.id, answer);
  };

  const edit = (turn: Turn, prompt: string) => {
    const answer = genericAnswer(prompt);
    update(turn.id, (t) => ({
      ...t,
      prompt,
      answers: [answer],
      shown: 0,
      sources: [],
      vote: undefined,
    }));
    respond(turn.id, answer);
  };

  const stop = () => {
    const partial = stream.stop();
    if (streamingTurn === null) return;
    update(streamingTurn, (t) => ({
      ...t,
      answers: t.answers.map((answer, index) => (index === t.shown ? partial : answer)),
    }));
    setStreamingTurn(null);
  };

  const busy = streamingTurn !== null;

  return (
    <div className="flex h-[36rem] w-full flex-col overflow-hidden rounded-xl border bg-background">
      <ChatThread busy={busy} className="flex-1">
        <FollowNewTurns count={turns.length} />
        {turns.map((turn) => {
          const live = streamingTurn === turn.id;
          const answer = live ? (stream.text ?? "") : (turn.answers[turn.shown] ?? "");
          const done = !live;
          return (
            <div key={turn.id} className="grid gap-6">
              <ChatMessage from="user" onEdit={busy ? undefined : (prompt) => edit(turn, prompt)}>
                <ChatMessageContent>{turn.prompt}</ChatMessageContent>
                <ChatMessageActions>
                  <CopyButton value={turn.prompt} label="Copy message" />
                  <ChatEditAction />
                </ChatMessageActions>
              </ChatMessage>
              <ChatMessage from="assistant" avatar={<Avatar />}>
                <ChatMarkdown streaming={live} sources={turn.sources}>
                  {answer}
                </ChatMarkdown>
                {done && turn.sources.length > 0 && <ChatSources sources={turn.sources} />}
                {done && (
                  <ChatMessageActions reveal={turn.id !== turns.at(-1)?.id}>
                    <CopyButton value={answer} label="Copy answer" />
                    <ChatAction
                      label="Good answer"
                      aria-pressed={turn.vote === "up"}
                      onClick={() =>
                        update(turn.id, (t) => ({ ...t, vote: t.vote === "up" ? undefined : "up" }))
                      }
                      className="aria-pressed:text-foreground"
                    >
                      <ThumbsUp className={turn.vote === "up" ? "fill-current" : undefined} />
                    </ChatAction>
                    <ChatAction
                      label="Bad answer"
                      aria-pressed={turn.vote === "down"}
                      onClick={() =>
                        update(turn.id, (t) => ({
                          ...t,
                          vote: t.vote === "down" ? undefined : "down",
                        }))
                      }
                      className="aria-pressed:text-foreground"
                    >
                      <ThumbsDown className={turn.vote === "down" ? "fill-current" : undefined} />
                    </ChatAction>
                    <ChatAction label="Retry" disabled={busy} onClick={() => retry(turn)}>
                      <RotateCcw />
                    </ChatAction>
                    <ChatBranchPicker
                      index={turn.shown}
                      count={turn.answers.length}
                      onIndexChange={(shown) => update(turn.id, (t) => ({ ...t, shown }))}
                    />
                  </ChatMessageActions>
                )}
              </ChatMessage>
            </div>
          );
        })}
      </ChatThread>
      <div className="mx-auto w-full max-w-3xl px-4 pb-4">
        <PromptInput
          value={text}
          onValueChange={setText}
          onSubmit={(value) => {
            setText("");
            send(value);
          }}
          status={busy ? "streaming" : "idle"}
          onStop={stop}
        >
          <PromptInputTextarea placeholder="Ask a follow-up…" />
          <PromptInputToolbar>
            <span className="px-1 text-xs text-muted-foreground">Replies are simulated</span>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </div>
  );
}

const markdownSample = `## Moving a project to the new theme

The new tokens replace the old \`--brand-*\` variables. Most apps need **two changes**, and an optional third:

1. Import \`eira.css\` once, at the root of your styles.
2. Swap any hard-coded colours for tokens, like \`bg-surface\` or \`text-muted-foreground\`.
3. *Optionally*, tune the hue in the [theme playground](/themes).

\`\`\`css
@import "tailwindcss";
@import "./eira.css";

.card {
  background: var(--surface);
}
\`\`\`

> Tokens change the palette, the corners and the feel of every animation at once.

---

Check the result in both light and dark mode before you ship.`;

const longAnswer = `${firstAnswer}\n\n${retryAnswer}`;

function Following() {
  const [streaming, setStreaming] = useState(false);
  const stream = useStream(() => setStreaming(false));
  const start = () => {
    setStreaming(true);
    stream.start(longAnswer);
  };
  const text = stream.text ?? longAnswer;

  return (
    <div className="grid w-full max-w-xl gap-3">
      <div className="h-80 overflow-hidden rounded-xl border bg-background">
        <ChatThread busy={streaming} className="h-full" contentClassName="py-4">
          <ChatMessage from="user">
            <ChatMessageContent>What makes a search box feel fast?</ChatMessageContent>
          </ChatMessage>
          <ChatMessage from="assistant" avatar={<Avatar />}>
            <ChatMarkdown streaming={streaming} sources={sources}>
              {text}
            </ChatMarkdown>
          </ChatMessage>
        </ChatThread>
      </div>
      <button
        type="button"
        onClick={start}
        disabled={streaming}
        className="inline-flex h-8 w-fit items-center gap-1.5 justify-self-center rounded-md border bg-surface px-3 text-sm hover:bg-accent disabled:opacity-50"
      >
        <Play className="size-3.5" aria-hidden="true" />
        {streaming ? "Streaming…" : "Stream an answer"}
      </button>
    </div>
  );
}

export function ChatThreadShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Conversation"
        description="Answers stream in word by word, with numbered citations that preview their source on hover and cards for the sources underneath. Ask a follow-up, retry an answer to page between versions, or edit your question to send it again."
        className="block"
      >
        <Conversation />
      </Demo>
      <Demo
        title="Markdown"
        description="ChatMarkdown renders what models write: headings, lists, quotes, links, inline code and fenced code. Here renderCode draws code blocks with CodeBlock for syntax highlighting."
        className="block"
      >
        <div className="mx-auto max-w-2xl">
          <ChatMarkdown renderCode={({ code, lang }) => <CodeBlock code={code} lang={lang} />}>
            {markdownSample}
          </ChatMarkdown>
        </div>
      </Demo>
      <Demo
        title="Following the stream"
        description="The thread keeps up with new text until you scroll up to read. Then a button rises to jump back down, with a dot when more has arrived."
      >
        <Following />
      </Demo>
    </div>
  );
}
