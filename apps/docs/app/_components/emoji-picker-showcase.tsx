"use client";

import { Button } from "@eira/ui/components/button";
import { EmojiPicker, EmojiPickerPopover, insertText } from "@eira/ui/components/emoji-picker";
import { Input } from "@eira/ui/components/input";
import { RichTextEditor } from "@eira/ui/components/rich-text-editor";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

function MessageBox() {
  const [messages, setMessages] = useState(["Launch day! 🚀", "The new homepage looks great 🎉"]);
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const send = () => {
    if (!draft.trim()) return;
    setMessages((list) => [...list, draft.trim()]);
    setDraft("");
  };

  return (
    <div className="grid w-full max-w-md gap-3">
      <ul className="grid gap-2">
        <AnimatePresence initial={false}>
          {messages.map((message, index) => (
            <motion.li
              // biome-ignore lint/suspicious/noArrayIndexKey: messages are only ever added
              key={index}
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="w-fit max-w-[85%] justify-self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground"
            >
              {message}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <form
        className="flex items-end gap-1 rounded-xl border bg-surface p-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <textarea
          ref={input}
          rows={1}
          aria-label="Message"
          placeholder="Write a message…"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          className="max-h-32 min-h-8 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none [field-sizing:content] placeholder:text-muted-foreground"
        />
        <EmojiPickerPopover side="top" onSelect={(emoji) => insertText(input.current, emoji)} />
        <Button type="submit" size="sm" disabled={!draft.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}

function OnItsOwn() {
  const [picked, setPicked] = useState<{ emoji: string; name: string } | null>(null);
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-8">
      <EmojiPicker
        autoFocus={false}
        onSelect={(emoji, details) => setPicked({ emoji, name: details.name })}
      />
      <div className="grid w-40 justify-items-center gap-2 text-center">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={picked?.emoji ?? "none"}
            initial={{ scale: 0.3, rotate: -20, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            exit={{ scale: 0.3, opacity: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 15 }}
            className="text-7xl leading-none"
          >
            {picked?.emoji ?? "🫥"}
          </motion.span>
        </AnimatePresence>
        <p className="text-sm text-muted-foreground first-letter:uppercase">
          {picked?.name ?? "Nothing picked yet"}
        </p>
      </div>
    </div>
  );
}

function StatusSetter() {
  const [emoji, setEmoji] = useState("🌴");
  const [status, setStatus] = useState("On holiday until Monday");
  return (
    <div className="flex w-full max-w-sm items-center gap-2">
      <EmojiPickerPopover align="start" onSelect={setEmoji}>
        <Button
          variant="outline"
          size="icon"
          aria-label={`Status emoji: ${emoji}`}
          className="text-lg"
        >
          <motion.span key={emoji} initial={{ scale: 0.4 }} animate={{ scale: 1 }}>
            {emoji}
          </motion.span>
        </Button>
      </EmojiPickerPopover>
      <Input
        aria-label="Status"
        value={status}
        onChange={(event) => setStatus(event.target.value)}
      />
    </div>
  );
}

export function EmojiPickerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="In a message box"
        description="The smiley opens the picker above the field; insertText puts the emoji at the caret, even mid-sentence, and React's onChange sees it. Search by name, pick a skin tone, and find your picks again under Recently used."
      >
        <MessageBox />
      </Demo>
      <Demo
        title="On its own"
        description="EmojiPicker without the popover, for a panel of its own. The category bar's marker follows as you scroll, and arrow keys move through the grid."
      >
        <OnItsOwn />
      </Demo>
      <Demo
        title="Status emoji"
        description="Any element can open it: here the button shows the emoji chosen."
      >
        <StatusSetter />
      </Demo>
      <Demo
        title="In the rich text editor"
        description="The Rich Text Editor has an Emoji button among its actions."
      >
        <RichTextEditor
          className="w-full max-w-lg"
          contentClassName="min-h-20"
          label="Update"
          toolbar="fixed"
          actions={["bold", "italic", "link", "emoji"]}
          placeholder="Share an update…"
        />
      </Demo>
    </div>
  );
}
