"use client";

import { Bubble, BubbleGroup, BubbleList } from "@eira/ui/components/bubble";
import {
  PromptInput,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputButton,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  type PromptStatus,
} from "@eira/ui/components/prompt-input";
import { Globe, ImageIcon, Paperclip } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

type Attachment = { id: number; name: string; detail: string; image?: boolean };

const samples: Omit<Attachment, "id">[] = [
  { name: "brand-guidelines.pdf", detail: "2.4 MB" },
  { name: "settings-mockup.png", detail: "840 KB", image: true },
  { name: "tokens.json", detail: "12 KB" },
];

const reply =
  "Here's a first pass: a settings page with an Appearance section, a theme toggle that follows the system until you pick, and the choice saved so it survives a reload.";

function Composer() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<PromptStatus>("idle");
  const [attachments, setAttachments] = useState<Attachment[]>([
    { id: 0, ...(samples[0] as Omit<Attachment, "id">) },
  ]);
  const [web, setWeb] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const next = useRef(1);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStatus("idle");
  };

  const send = (value: string) => {
    setSent(value || `${attachments.length} attachment${attachments.length === 1 ? "" : "s"}`);
    setText("");
    setAttachments([]);
    setAnswer("");
    setStatus("submitting");
    timers.current.push(
      setTimeout(() => {
        setStatus("streaming");
        const words = reply.split(" ");
        words.forEach((_, index) => {
          timers.current.push(
            setTimeout(() => {
              setAnswer(words.slice(0, index + 1).join(" "));
              if (index === words.length - 1) setStatus("idle");
            }, index * 90),
          );
        });
      }, 700),
    );
  };

  return (
    <div className="grid w-full gap-4">
      {sent && (
        <BubbleList aria-label="Conversation" className="gap-3">
          <BubbleGroup from="user">
            <Bubble>{sent}</Bubble>
          </BubbleGroup>
          {answer && (
            <BubbleGroup from="assistant">
              <Bubble streaming={status === "streaming"}>{answer}</Bubble>
            </BubbleGroup>
          )}
        </BubbleList>
      )}
      <PromptInput
        value={text}
        onValueChange={setText}
        onSubmit={send}
        status={status}
        onStop={stop}
        allowEmpty={attachments.length > 0}
      >
        <PromptInputAttachments>
          {attachments.map((file) => (
            <PromptInputAttachment
              key={file.id}
              name={file.name}
              detail={file.detail}
              preview={file.image ? <ImageIcon /> : undefined}
              onRemove={() =>
                setAttachments((current) => current.filter((item) => item.id !== file.id))
              }
            />
          ))}
        </PromptInputAttachments>
        <PromptInputTextarea
          aria-label="Message"
          placeholder="Ask Eira to build something…"
          maxRows={6}
        />
        <PromptInputToolbar>
          <PromptInputButton
            aria-label="Attach a file"
            disabled={attachments.length >= 4}
            onClick={() => {
              const sample = samples[next.current % samples.length] as Omit<Attachment, "id">;
              setAttachments((current) => [...current, { id: next.current, ...sample }]);
              next.current += 1;
            }}
          >
            <Paperclip />
          </PromptInputButton>
          <PromptInputButton aria-pressed={web} onClick={() => setWeb((on) => !on)}>
            <Globe /> Search
          </PromptInputButton>
          <span className="ml-auto hidden text-xs text-muted-foreground sm:inline">
            Shift + Enter for a new line
          </span>
          <PromptInputSubmit className="sm:ml-2" />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}

export function PromptInputShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Chat composer"
        description="Type a few lines: the field grows, then scrolls. Send turns into a spinner, then a stop button while the reply streams in. Attachments pop in and out, and the toolbar holds your own controls."
        wide
        className="block"
      >
        <Composer />
      </Demo>
    </div>
  );
}
