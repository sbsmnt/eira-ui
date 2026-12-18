"use client";

import { Button } from "@eira/ui/components/button";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@eira/ui/components/prompt-input";
import { TokenUsage } from "@eira/ui/components/token-usage";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Conversation() {
  const [messages, setMessages] = useState(24_000);
  const parts = [
    { name: "Instructions", tokens: 6_000 },
    { name: "Files", tokens: 52_000 },
    { name: "Messages", tokens: messages },
  ];
  return (
    <div className="grid w-full max-w-sm gap-4">
      <TokenUsage variant="card" max={200_000} parts={parts} cost={messages * 0.000012}>
        <Button
          size="sm"
          variant="outline"
          disabled={messages <= 8_000}
          onClick={() => setMessages(8_000)}
        >
          Summarise the conversation
        </Button>
      </TokenUsage>
      <Button
        size="sm"
        className="justify-self-start"
        onClick={() => setMessages((count) => count + 22_000)}
      >
        Send a long message
      </Button>
    </div>
  );
}

export function TokenUsageShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="As a conversation grows"
        description="Send a few long messages to see it turn amber, then red. Summarising makes room again."
      >
        <Conversation />
      </Demo>
      <Demo
        title="In a message box"
        description="The ring takes hardly any room. Press it for the details."
        className="block"
      >
        <PromptInput className="w-full">
          <PromptInputTextarea aria-label="Message" placeholder="Ask anything…" />
          <PromptInputToolbar>
            <TokenUsage
              className="ml-auto"
              max={200_000}
              parts={[
                { name: "Instructions", tokens: 6_000 },
                { name: "Files", tokens: 31_000 },
                { name: "Messages", tokens: 47_000 },
              ]}
              cost={0.42}
            />
            <PromptInputSubmit className="ml-0" />
          </PromptInputToolbar>
        </PromptInput>
      </Demo>
      <Demo title="Levels" description="Fine, filling up, almost full, and over the limit.">
        <div className="flex flex-wrap gap-4">
          {[40_000, 158_000, 187_000, 214_000].map((used) => (
            <TokenUsage key={used} max={200_000} used={used} />
          ))}
        </div>
      </Demo>
    </div>
  );
}
