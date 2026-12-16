"use client";

import { Avatar, AvatarFallback } from "@eira/ui/components/avatar";
import {
  Bubble,
  BubbleActions,
  BubbleGroup,
  BubbleList,
  BubbleTyping,
} from "@eira/ui/components/bubble";
import { CodeBlockCopyButton } from "@eira/ui/components/code-block";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@eira/ui/components/input-group";
import { ArrowUp, RotateCcw, ThumbsUp } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

type Message = { id: number; from: "user" | "assistant"; text: string };

const replies = [
  "Good idea. I'd put the toggle in the header, next to the account menu, and remember the choice in localStorage so it survives a reload.",
  "Sure. Motion tokens live in eira.css as --duration-* and --ease-*, so a theme can slow everything down at once.",
  "Done! Anything else you'd like to change?",
];

const now = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** Reveals a reply a few words at a time, as a model's output would arrive. */
function useStreamedText(full: string | null, onDone: () => void) {
  const [shown, setShown] = useState("");
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (full == null) return;
    const words = full.split(" ");
    let count = 0;
    setShown("");
    const timer = setInterval(() => {
      count += 1 + Math.floor(Math.random() * 2);
      setShown(words.slice(0, count).join(" "));
      if (count >= words.length) {
        clearInterval(timer);
        done.current();
      }
    }, 70);
    return () => clearInterval(timer);
  }, [full]);
  return shown;
}

function Assistant() {
  return (
    <Avatar size="sm">
      <AvatarFallback name="Eira" />
    </Avatar>
  );
}

function Chat() {
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, from: "assistant", text: "Hi! What are we building today?" },
    { id: 2, from: "user", text: "A settings page." },
    { id: 3, from: "user", text: "It needs a dark mode toggle." },
  ]);
  const [draft, setDraft] = useState("");
  const [phase, setPhase] = useState<"idle" | "typing" | "streaming">("idle");
  const [reply, setReply] = useState<string | null>(null);
  const replyIndex = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);

  const streamed = useStreamedText(phase === "streaming" ? reply : null, () => {
    setMessages((current) => [
      ...current,
      { id: Date.now(), from: "assistant", text: reply ?? "" },
    ]);
    setReply(null);
    setPhase("idle");
  });

  // Keep the newest message in view as the conversation grows.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs whenever the conversation changes
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, phase, streamed]);

  const send = () => {
    const text = draft.trim();
    if (!text || phase !== "idle") return;
    setMessages((current) => [...current, { id: Date.now(), from: "user", text }]);
    setDraft("");
    setPhase("typing");
    setTimeout(() => {
      setReply(replies[replyIndex.current % replies.length] ?? "");
      replyIndex.current += 1;
      setPhase("streaming");
    }, 1100);
  };

  // Consecutive messages from one sender share a group.
  const groups: Message[][] = [];
  for (const message of messages) {
    const last = groups.at(-1);
    if (last && last[0]?.from === message.from) last.push(message);
    else groups.push([message]);
  }

  return (
    <div className="grid w-full gap-3">
      <div
        ref={scroller}
        className="h-80 overflow-y-auto rounded-lg border bg-background p-4 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]"
      >
        <BubbleList aria-label="Conversation">
          <BubbleGroup from="system">
            <Bubble>Today</Bubble>
          </BubbleGroup>
          {groups.map((group, index) => {
            const from = group[0]?.from ?? "assistant";
            const last = index === groups.length - 1;
            return (
              <BubbleGroup
                key={group[0]?.id}
                from={from}
                avatar={from === "assistant" ? <Assistant /> : undefined}
                name={from === "assistant" ? "Eira" : undefined}
                time={index === 0 ? "09:41" : undefined}
                status={from === "user" && last && phase === "idle" ? "Read" : undefined}
              >
                {group.map((message) => (
                  <Bubble key={message.id}>{message.text}</Bubble>
                ))}
                {from === "assistant" && (
                  <BubbleActions>
                    <CodeBlockCopyButton
                      label="Copy message"
                      value={group.map((m) => m.text).join("\n")}
                    />
                    <InputGroupButton size="icon-xs" aria-label="Good answer">
                      <ThumbsUp />
                    </InputGroupButton>
                    <InputGroupButton size="icon-xs" aria-label="Try again">
                      <RotateCcw />
                    </InputGroupButton>
                  </BubbleActions>
                )}
              </BubbleGroup>
            );
          })}
          <AnimatePresence>
            {phase !== "idle" && (
              <BubbleGroup key="pending" from="assistant" avatar={<Assistant />} time={now()}>
                {phase === "typing" ? (
                  <BubbleTyping label="Eira is typing" />
                ) : (
                  <Bubble streaming>{streamed}</Bubble>
                )}
              </BubbleGroup>
            )}
          </AnimatePresence>
        </BubbleList>
      </div>
      <InputGroup>
        <InputGroupTextarea
          aria-label="Message"
          placeholder="Write a reply…"
          rows={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            variant="primary"
            aria-label="Send"
            disabled={!draft.trim() || phase !== "idle"}
            onClick={send}
          >
            <ArrowUp />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}

export function BubbleShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Conversation"
        description="Send a message: it springs up from its corner, the typing dots bounce, then the reply streams in behind a caret. Messages from one sender stack with tighter corners, and hovering a reply shows its actions."
        wide
        className="block"
      >
        <Chat />
      </Demo>
    </div>
  );
}
