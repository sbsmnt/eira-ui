"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@eira/ui/components/avatar";
import { Button } from "@eira/ui/components/button";
import { type Reaction, Reactions } from "@eira/ui/components/reactions";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const quick = ["👍", "❤️", "😂", "🎉", "😮", "👀"];

function Message() {
  return (
    <div className="flex w-full max-w-lg gap-3 rounded-xl border bg-surface p-4">
      <Avatar className="size-9">
        <AvatarImage src="/avatars/abstract-2.svg" alt="" />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 gap-2">
        <p className="text-sm">
          <span className="font-medium">Ana Lopes</span>{" "}
          <span className="text-xs text-muted-foreground">10:42</span>
        </p>
        <p className="text-sm">
          The new checkout is live for everyone. Conversion is up 12% in the first hour 🚀
        </p>
        <Reactions
          quick={quick}
          defaultValue={[
            {
              emoji: "🎉",
              count: 5,
              name: "party popper",
              people: ["Ben", "Cam", "Dev", "Eli", "Fay"],
            },
            { emoji: "🚀", count: 2, reacted: true, name: "rocket", people: ["Ben"] },
            { emoji: "👀", count: 1, name: "eyes", people: ["Gus"] },
          ]}
        />
      </div>
    </div>
  );
}

const comments = [
  {
    author: "Ben Okafor",
    text: "Can we keep the old flow behind a flag for a week?",
    reactions: [{ emoji: "👍", count: 3, name: "thumbs up", people: ["Ana", "Cam", "Dev"] }],
  },
  {
    author: "Cam Reyes",
    text: "Copy on the confirmation page needs a pass.",
    reactions: [] as Reaction[],
  },
];

function Comments() {
  return (
    <ul className="grid w-full max-w-md divide-y rounded-lg border bg-surface">
      {comments.map((comment) => (
        <li key={comment.author} className="grid gap-1.5 p-3">
          <p className="text-xs font-medium">{comment.author}</p>
          <p className="text-sm">{comment.text}</p>
          <Reactions size="sm" defaultValue={comment.reactions} />
        </li>
      ))}
    </ul>
  );
}

const others = ["Ana", "Ben", "Cam", "Dev"];
const emojis = [
  { emoji: "❤️", name: "red heart" },
  { emoji: "🔥", name: "fire" },
  { emoji: "👏", name: "clapping hands" },
];

function Live() {
  const [reactions, setReactions] = useState<Reaction[]>([
    { emoji: "❤️", count: 4, name: "red heart", people: ["Ana", "Ben", "Cam", "Dev"] },
  ]);

  /** Someone else reacts, as an update from the server would arrive. */
  const someoneReacts = () => {
    const person = others[Math.floor(Math.random() * others.length)] ?? "Ana";
    const pick = emojis[Math.floor(Math.random() * emojis.length)] ?? emojis[0];
    if (!pick) return;
    setReactions((list) => {
      const existing = list.find((reaction) => reaction.emoji === pick.emoji);
      if (!existing) return [...list, { ...pick, count: 1, people: [person] }];
      return list.map((reaction) =>
        reaction === existing
          ? { ...reaction, count: reaction.count + 1, people: [...(reaction.people ?? []), person] }
          : reaction,
      );
    });
  };

  return (
    <div className="grid justify-items-center gap-4">
      <div className="grid justify-items-center gap-1 text-center">
        <p className="text-2xl font-semibold">Version 2.0 is out</p>
        <p className="text-sm text-muted-foreground">React to the announcement</p>
      </div>
      <Reactions value={reactions} onValueChange={setReactions} quick={quick} />
      <Button variant="outline" size="sm" onClick={someoneReacts}>
        Someone else reacts
      </Button>
    </div>
  );
}

export function ReactionsShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="On a message"
        description="Click a reaction to add or take back yours: the emoji pops, a few copies float up, and the count rolls. Hover to see who reacted. The add button offers quick reactions first, and the full Emoji Picker one step further."
      >
        <Message />
      </Demo>
      <Demo
        title="Small, under comments"
        description='size="sm" for denser lists. Without quick, the add button opens the Emoji Picker straight away.'
      >
        <Comments />
      </Demo>
      <Demo
        title="Live counts"
        description="Controlled with value and onValueChange, so updates from elsewhere, such as other people reacting, roll in too."
      >
        <Live />
      </Demo>
    </div>
  );
}
