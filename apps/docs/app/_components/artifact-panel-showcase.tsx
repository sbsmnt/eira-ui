"use client";

import {
  type Artifact,
  ArtifactCard,
  ArtifactFrame,
  ArtifactMain,
  ArtifactPanel,
  ArtifactWorkspace,
} from "@eira/ui/components/artifact-panel";
import { Button } from "@eira/ui/components/button";
import { ChatMessage, ChatMessageContent, ChatThread } from "@eira/ui/components/chat-thread";
import { FileText, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { Demo } from "~/app/_components/demo";

/** Stands in for what a model would write. */
function timerPage(background: string, accent: string) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Tea timer</title>
    <style>
      body {
        display: grid;
        place-content: center;
        justify-items: center;
        gap: 24px;
        height: 100vh;
        margin: 0;
        background: ${background};
        color: ${accent};
        font-family: system-ui, sans-serif;
      }
      time {
        font-size: 72px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      button {
        padding: 12px 28px;
        border: 0;
        border-radius: 99px;
        background: ${accent};
        color: ${background};
        font: inherit;
        cursor: pointer;
      }
    </style>
  </head>
  <body>
    <time>3:00</time>
    <button>Start</button>
    <script>
      const time = document.querySelector("time");
      const button = document.querySelector("button");
      let left = 180;
      let timer;

      button.onclick = () => {
        if (timer) {
          clearInterval(timer);
          timer = undefined;
        } else {
          timer = setInterval(tick, 1000);
        }
        button.textContent = timer ? "Pause" : "Start";
      };

      function tick() {
        left = Math.max(0, left - 1);
        const seconds = String(left % 60).padStart(2, "0");
        time.textContent = Math.floor(left / 60) + ":" + seconds;
      }
    </script>
  </body>
</html>`;
}

const pages = [timerPage("#eef2ff", "#3730a3"), timerPage("#fff1e6", "#9a3412")];

function Workspace() {
  const [versions, setVersions] = useState([pages[0] ?? ""]);
  const [asked, setAsked] = useState(1);
  const [written, setWritten] = useState<number | null>(null);
  const [active, setActive] = useState<string | null>("timer");
  const next = pages[1] ?? "";

  // Pretends to stream the second version in.
  useEffect(() => {
    if (written === null) return;
    const timer = setTimeout(() => {
      if (written < next.length) return setWritten(written + 24);
      setVersions((all) => [...all, next]);
      setWritten(null);
    }, 40);
    return () => clearTimeout(timer);
  }, [written, next]);

  const artifact: Artifact = {
    id: "timer",
    title: "Tea timer",
    description: "Web page",
    icon: <Timer />,
    lang: "html",
    filename: "tea-timer.html",
    streaming: written !== null,
    versions: [
      ...versions.map((code) => ({
        code,
        preview: <ArtifactFrame html={code} title="Tea timer" />,
      })),
      ...(written === null ? [] : [{ code: next.slice(0, written) }]),
    ],
  };

  return (
    <ArtifactWorkspace
      artifacts={[artifact]}
      active={active}
      onActiveChange={setActive}
      onRestore={(_, version) => setVersions((all) => [...all, all[version - 1] ?? ""])}
      className="h-[34rem] w-full rounded-xl border bg-background"
    >
      <ArtifactMain className="flex flex-col">
        <ChatThread className="min-h-0 flex-1 p-4">
          <ChatMessage from="user">
            <ChatMessageContent>Make me a timer for tea.</ChatMessageContent>
          </ChatMessage>
          <ChatMessage from="assistant">
            <ChatMessageContent>Here it is, set to three minutes.</ChatMessageContent>
            <ArtifactCard artifact="timer" version={1} />
          </ChatMessage>
          {asked > 1 && (
            <ChatMessage from="user">
              <ChatMessageContent>Could it look warmer?</ChatMessageContent>
            </ChatMessage>
          )}
          {asked > 1 && (
            <ChatMessage from="assistant">
              <ChatMessageContent>Changing it to peach and rust.</ChatMessageContent>
              <ArtifactCard artifact="timer" version={2} />
            </ChatMessage>
          )}
        </ChatThread>
        <div className="border-t p-3">
          <Button
            size="sm"
            disabled={asked > 1}
            onClick={() => {
              setAsked(2);
              setWritten(0);
              setActive("timer");
            }}
          >
            Ask for a warmer look
          </Button>
        </div>
      </ArtifactMain>
      <ArtifactPanel />
    </ArtifactWorkspace>
  );
}

const files: Artifact[] = [
  {
    id: "plan",
    title: "Opening week plan",
    description: "Document",
    icon: <FileText />,
    versions: [
      {
        preview: (
          <article className="mx-auto grid max-w-prose gap-3 p-6 text-sm leading-relaxed">
            <h3 className="text-xl font-semibold">Opening week</h3>
            <p>Keep the menu short: two soups, one bread, and whatever the market has that day.</p>
            <p>Invite the street first. Friends and press can wait for the second week.</p>
          </article>
        ),
      },
    ],
  },
  {
    id: "prices",
    title: "Prices",
    description: "JSON",
    lang: "json",
    filename: "prices.json",
    versions: [{ code: '{\n  "soup": 6.5,\n  "bread": 3,\n  "coffee": 2.2\n}' }],
  },
];

export function ArtifactPanelShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Beside a chat"
        description="Ask for the change to watch a new version being written. Then go back to the first one, restore it, or drag the edge to resize."
        className="block"
      >
        <Workspace />
      </Demo>
      <Demo
        title="Documents and files"
        description="A version can have a preview, code or both. The panel only offers what there is."
        className="block"
      >
        <ArtifactWorkspace
          artifacts={files}
          className="h-96 w-full rounded-xl border bg-background"
        >
          <ArtifactMain className="grid content-center justify-items-center gap-2 p-4">
            <ArtifactCard artifact="plan" />
            <ArtifactCard artifact="prices" />
          </ArtifactMain>
          <ArtifactPanel />
        </ArtifactWorkspace>
      </Demo>
    </div>
  );
}
