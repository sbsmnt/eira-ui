"use client";

import { type AiModel, ModelSelector } from "@eira/ui/components/model-selector";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@eira/ui/components/prompt-input";
import { Switch } from "@eira/ui/components/switch";
import { Feather, Mountain, Wind } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

// Made-up models, with made-up prices.
const models: AiModel[] = [
  {
    id: "summit-large",
    name: "Summit Large",
    provider: "Summit",
    icon: <Mountain />,
    description: "Hard problems and long tasks",
    contextWindow: 400_000,
    price: { input: 5, output: 25 },
    features: ["Images", "Files", "Tools", "Reasoning"],
  },
  {
    id: "summit-medium",
    name: "Summit Medium",
    provider: "Summit",
    icon: <Mountain />,
    description: "Good at most things",
    badge: "New",
    contextWindow: 200_000,
    price: { input: 2, output: 10 },
    features: ["Images", "Files", "Tools"],
  },
  {
    id: "summit-small",
    name: "Summit Small",
    provider: "Summit",
    icon: <Mountain />,
    description: "Quick, short answers",
    contextWindow: 128_000,
    price: { input: 0.3, output: 1.2 },
    features: ["Tools"],
  },
  {
    id: "breeze-pro",
    name: "Breeze Pro",
    provider: "Breeze",
    icon: <Wind />,
    description: "Reads very long documents",
    contextWindow: 2_000_000,
    price: { input: 3, output: 12 },
    features: ["Images", "Video", "Files"],
  },
  {
    id: "breeze-lite",
    name: "Breeze Lite",
    provider: "Breeze",
    icon: <Wind />,
    description: "Cheap, for simple work",
    contextWindow: 1_000_000,
    price: { input: 0.1, output: 0.4 },
    features: ["Images"],
  },
  {
    id: "quill-code",
    name: "Quill Code",
    provider: "Quill",
    icon: <Feather />,
    description: "Writes and reviews code",
    contextWindow: 256_000,
    price: { input: 1.5, output: 6 },
    features: ["Tools", "Reasoning"],
  },
  {
    id: "quill-max",
    name: "Quill Max",
    provider: "Quill",
    icon: <Feather />,
    description: "Works through big codebases",
    contextWindow: 1_000_000,
    price: { input: 8, output: 40 },
    features: ["Files", "Tools", "Reasoning"],
    disabled: true,
    disabledReason: "Needs the Team plan",
  },
];

function Composer() {
  const [model, setModel] = useState("summit-medium");
  const [thinking, setThinking] = useState(false);
  return (
    <PromptInput className="w-full">
      <PromptInputTextarea aria-label="Message" placeholder="Ask anything…" />
      <PromptInputToolbar>
        <ModelSelector models={models} value={model} onValueChange={setModel}>
          <label htmlFor="think-longer" className="flex items-center justify-between gap-4">
            <span className="grid">
              Think longer
              <span className="text-xs text-muted-foreground">Slower, with better answers</span>
            </span>
            <Switch id="think-longer" checked={thinking} onCheckedChange={setThinking} />
          </label>
        </ModelSelector>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

export function ModelSelectorShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="In a message box"
        description="The panel follows the model you're on. Search finds features as well as names: try “video” or “reasoning”. The switch at the bottom is the demo's own."
        className="block"
      >
        <Composer />
      </Demo>
      <Demo
        title="A short list"
        description="With only names and a few words, there's no search and no panel."
      >
        <ModelSelector
          className="border"
          defaultValue="fast"
          label="Mode"
          models={[
            { id: "fast", name: "Fast", description: "Answers straight away" },
            { id: "careful", name: "Careful", description: "Takes time to think" },
            { id: "auto", name: "Automatic", description: "Picks one for each question" },
          ]}
        />
      </Demo>
    </div>
  );
}
