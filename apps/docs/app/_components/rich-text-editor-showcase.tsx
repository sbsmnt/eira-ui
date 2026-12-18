"use client";

import { markdownToHtml, RichTextEditor } from "@eira/ui/components/rich-text-editor";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const post = `<h2>Spring sale notes</h2><p>Select any of this text to bring up the toolbar. Try making a phrase <strong>bold</strong>, turning a line into a <a href="https://example.com">link</a>, or this paragraph into a quote.</p><ul><li>Launch on Monday at 9am</li><li>Send the reminder on Thursday</li></ul>`;

function WithHtml() {
  const [html, setHtml] = useState(post);
  return (
    <div className="grid w-full max-w-2xl gap-3">
      <RichTextEditor label="Post" defaultValue={post} onValueChange={setHtml} />
      <pre className="max-h-32 overflow-auto rounded-md bg-muted px-3 py-2 font-mono text-xs whitespace-pre-wrap text-muted-foreground">
        {html}
      </pre>
    </div>
  );
}

const recipe = `# Pancakes

Enough for **four people**, or *two* hungry ones.

- 200 g of flour
- 2 eggs
- 300 ml of milk

> Let the batter rest. You should too.
`;

const marks = [
  ["# Title", "Heading, with ## and ### for smaller ones"],
  ["- Item", "Bulleted list"],
  ["1. Item", "Numbered list"],
  ["> Words", "Quote"],
  ["**bold**", "Bold"],
  ["*italic*", "Italic"],
  ["~~gone~~", "Strikethrough"],
  ["`code`", "Code"],
  ["[Eira](https://eira.example)", "Link"],
  ["``` and Enter", "Block of code"],
  ["--- and Enter", "Line across"],
] as const;

function WithMarkdown() {
  return (
    <div className="grid w-full max-w-2xl gap-5">
      <RichTextEditor
        label="Recipe"
        defaultValue={markdownToHtml(recipe)}
        contentClassName="min-h-64"
      />
      <dl className="grid gap-x-8 gap-y-2 text-xs sm:grid-cols-2">
        {marks.map(([mark, meaning]) => (
          <div key={mark} className="flex items-baseline justify-between gap-4">
            <dt className="font-mono whitespace-nowrap">{mark}</dt>
            <dd className="text-right text-muted-foreground">{meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function RichTextEditorShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Floating toolbar"
        description="Select text and the toolbar springs up over it, following the selection as it changes. Buttons light up for what's applied there. ⌘K adds a link, and Alt+F10 moves into the toolbar from the keyboard. Below, the HTML it hands to onValueChange."
      >
        <WithHtml />
      </Demo>
      <Demo
        title="Markdown"
        description="Type Markdown and it turns into formatting as you go. Press ⌘Z or Backspace straight after to get back what you typed. Pasted Markdown is formatted too, and ⇧⌘V pastes it as it is. This one starts from Markdown, through markdownToHtml. Set markdown={false} to turn it off."
      >
        <WithMarkdown />
      </Demo>
      <Demo
        title="Fixed toolbar"
        description='toolbar="fixed" keeps it above the text, where it is always in reach, with the Emoji Picker one click away.'
      >
        <RichTextEditor
          className="w-full max-w-2xl"
          label="Product description"
          toolbar="fixed"
          placeholder="Describe the product…"
        />
      </Demo>
      <Demo
        title="Comment box"
        description="A smaller set of actions, and both toolbars, for a quick reply."
      >
        <RichTextEditor
          className="w-full max-w-lg"
          contentClassName="min-h-20"
          label="Comment"
          toolbar="both"
          actions={["bold", "italic", "strike", "link", "emoji"]}
          placeholder="Write a comment…"
        />
      </Demo>
    </div>
  );
}
