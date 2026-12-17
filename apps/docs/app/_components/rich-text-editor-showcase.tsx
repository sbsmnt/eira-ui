"use client";

import { RichTextEditor } from "@eira/ui/components/rich-text-editor";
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
