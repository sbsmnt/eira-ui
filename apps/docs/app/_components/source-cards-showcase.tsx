"use client";

import { Button } from "@eira/ui/components/button";
import { ChatMarkdown } from "@eira/ui/components/chat-thread";
import {
  type Source,
  SourceCards,
  SourceCitation,
  SourceStack,
  Sources,
} from "@eira/ui/components/source-cards";
import { useEffect, useState } from "react";
import { Demo } from "~/app/_components/demo";

const sources: Source[] = [
  {
    title: "Swifts sleep on the wing",
    url: "https://fieldnotes.example/swifts-asleep",
    site: "Field Notes",
    date: "May 2026",
    description: "What ten months of tracking showed about birds that rarely land.",
    quote:
      "Some of the birds we followed did not touch down once between leaving the nest and coming back to it, ten months later.",
  },
  {
    title: "How a swift climbs at dusk, and why",
    url: "https://birdjournal.example/dusk-ascent",
    site: "Bird Journal",
    date: "2024",
    description: "Twice a day, swifts rise to over two kilometres.",
    quote:
      "The climb at dusk is followed by a long, slow glide, which is when we believe most of the sleep happens.",
  },
  {
    title: "Half a brain at a time",
    url: "https://sleeplab.example/one-sided-sleep",
    site: "Sleep Lab",
    date: "2025",
    description: "Frigatebirds, dolphins and ducks can rest one side while the other keeps watch.",
    quote:
      "One half of the brain shows the slow waves of sleep while the other stays alert enough to steer.",
  },
  {
    title: "Putting up a swift box",
    url: "https://fieldnotes.example/swift-box",
    site: "Field Notes",
    description: "Where to hang one, how high, and when to expect visitors.",
  },
  {
    title: "Swift numbers, year by year",
    url: "https://skycount.example/swifts",
    site: "Sky Count",
    date: "2026",
    description: "Counts from volunteers in 40 towns since 2009.",
  },
];

function Answer() {
  return (
    <Sources sources={sources} className="w-full max-w-2xl gap-5">
      <p className="text-sm leading-relaxed">
        Yes. Common swifts can stay in the air for up to ten months without landing{" "}
        <SourceCitation source={1} />. They climb high at dusk and then glide, which is probably
        when they sleep <SourceCitation source={[2, 3]} variant="site" />. Once they do come down,
        it's to nest, and a box under the roof helps <SourceCitation source={4} />.
      </p>
      <SourceCards />
    </Sources>
  );
}

function Searching() {
  const [found, setFound] = useState(sources.length);
  const loading = found < sources.length;
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setFound(found + 1), 700);
    return () => clearTimeout(timer);
  }, [found, loading]);
  return (
    <Sources sources={sources.slice(0, found)} className="w-full max-w-2xl">
      <SourceCards layout="grid" loading={loading} />
      <Button
        size="sm"
        variant="outline"
        className="justify-self-start"
        disabled={loading}
        onClick={() => setFound(0)}
      >
        Search again
      </Button>
    </Sources>
  );
}

const answer = `Swifts sleep **while flying**, most likely one half of the brain at a time [3].

- They climb to over two kilometres at dusk [2]
- Then they glide for hours [1]`;

export function SourceCardsShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="An answer with its sources"
        description="Point at a citation to read the passage behind it and light up its card. The one naming a site holds two sources: page through them."
        className="flex justify-center"
      >
        <Answer />
      </Demo>
      <Demo
        title="While it searches"
        description="Sources arrive one by one, with placeholders for what's still to come."
        className="flex justify-center"
      >
        <Searching />
      </Demo>
      <Demo
        title="List"
        description="One line each, for a side panel or a long list."
        className="flex justify-center"
      >
        <Sources sources={sources} className="w-full max-w-lg">
          <SourceCards layout="list" max={3} />
        </Sources>
      </Demo>
      <Demo
        title="Stack"
        description="All the sources behind one small pill, with a mark for each site."
      >
        <Sources sources={sources}>
          <SourceStack />
        </Sources>
      </Demo>
      <Demo
        title="In a chat"
        description="Chat Thread turns [1] in a model's Markdown into citations. Pass renderCitation to use these."
        className="flex justify-center"
      >
        <Sources sources={sources} className="w-full max-w-2xl">
          <ChatMarkdown
            sources={sources}
            renderCitation={({ number }) => <SourceCitation source={number} />}
          >
            {answer}
          </ChatMarkdown>
          <SourceStack />
        </Sources>
      </Demo>
    </div>
  );
}
