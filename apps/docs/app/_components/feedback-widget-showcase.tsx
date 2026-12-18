"use client";

import { Button } from "@eira/ui/components/button";
import { type Feedback, FeedbackWidget } from "@eira/ui/components/feedback-widget";
import { Popover, PopoverContent, PopoverTrigger } from "@eira/ui/components/popover";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

/** Stands in for your server. */
const send = (_feedback: Feedback) => new Promise((done) => setTimeout(done, 900));

function Thumbs() {
  const [round, setRound] = useState(0);
  return (
    <div className="grid w-full max-w-md gap-3">
      <FeedbackWidget key={round} question="Was this page helpful?" onSubmit={send} />
      <Button
        size="sm"
        variant="ghost"
        className="justify-self-center"
        onClick={() => setRound(round + 1)}
      >
        Start again
      </Button>
    </div>
  );
}

export function FeedbackWidgetShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Thumbs"
        description="The answer counts straight away. The comment is a bonus."
        className="flex min-h-72 items-start justify-center"
      >
        <Thumbs />
      </Demo>
      <Demo
        title="Recommendation score"
        description="From 0 to 10. The next question depends on the answer."
      >
        <FeedbackWidget
          variant="nps"
          followUp={(score) =>
            score >= 9
              ? "What do you like most?"
              : score >= 7
                ? "What would make it a 10?"
                : "What let you down?"
          }
          onSubmit={send}
        />
      </Demo>
      <Demo
        title="Faces, in a popover"
        description="Without a comment box, it thanks people as soon as they pick."
      >
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">Give feedback</Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <FeedbackWidget
              variant="faces"
              question="How was checking out?"
              className="w-72 border-0"
            />
          </PopoverContent>
        </Popover>
      </Demo>
    </div>
  );
}
