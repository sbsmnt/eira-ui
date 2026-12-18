"use client";

import {
  CommentComposer,
  CommentPin,
  CommentThread,
  type CommentThreadProps,
  type ThreadComment,
} from "@eira/ui/components/comment-thread";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const me = { id: "ana", name: "Ana Prata" };
const tom = { id: "tom", name: "Tom Reis" };
const ines = { id: "ines", name: "Inês Luz" };

const team = [
  { id: "ana", label: "Ana Prata", description: "Writes the guide" },
  { id: "tom", label: "Tom Reis", description: "Front desk" },
  { id: "ines", label: "Inês Luz", description: "Programme" },
];

const first: ThreadComment[] = [
  {
    id: "1",
    author: tom,
    text: "Is it still under 12? I told a family under 14 on Sunday.",
    time: "Yesterday",
    reactions: [{ emoji: "👀", count: 1, people: ["Inês Luz"] }],
  },
  {
    id: "2",
    author: ines,
    text: "It changed in October. @Ana Prata, can you check the leaflet says the same?",
    time: "3 hours ago",
  },
  { id: "3", author: me, text: "It does, I just looked.", time: "1 hour ago" },
];

/** Keeps a thread in memory, where an app would save it. */
function useThread(initial: ThreadComment[]) {
  const [comments, setComments] = useState(initial);
  const [resolved, setResolved] = useState(false);
  const change = (id: string, next: Partial<ThreadComment>) =>
    setComments((all) => all.map((each) => (each.id === id ? { ...each, ...next } : each)));
  return {
    comments,
    resolved,
    onResolvedChange: setResolved,
    onReply: (text: string) =>
      setComments((all) => [
        ...all,
        { id: crypto.randomUUID(), author: me, text, time: "Just now" },
      ]),
    onEdit: (id: string, text: string) => change(id, { text, edited: true }),
    onDelete: (id: string) => setComments((all) => all.filter((each) => each.id !== id)),
    onReactionsChange: (id: string, reactions: ThreadComment["reactions"]) =>
      change(id, { reactions }),
  } satisfies Partial<CommentThreadProps>;
}

function Settling() {
  const thread = useThread(first);
  return (
    <CommentThread
      {...thread}
      me={me}
      people={team}
      quote="Free for anyone under 12"
      className="max-w-md"
    />
  );
}

const long: ThreadComment[] = [
  { id: "1", author: ines, text: "Which photo goes on the cover?", time: "Monday" },
  { id: "2", author: tom, text: "The staircase.", time: "Monday" },
  { id: "3", author: ines, text: "Too dark in print, I think.", time: "Monday" },
  { id: "4", author: tom, text: "The garden, then?", time: "Tuesday" },
  { id: "5", author: ines, text: "Only if it's the one with the bench.", time: "Tuesday" },
  { id: "6", author: tom, text: "That's the one I meant.", time: "Tuesday" },
  { id: "7", author: ines, text: "Garden with the bench it is.", time: "Wednesday" },
];

type Place = { id: string; x: number; y: number; thread: ThreadComment[] };

const places: Place[] = [
  { id: "door", x: 0.24, y: 0.6, thread: first.slice(0, 2) },
  { id: "garden", x: 0.74, y: 0.52, thread: long.slice(0, 1) },
];

function Pinned({ place }: { place: Place }) {
  const thread = useThread(place.thread);
  const [read, setRead] = useState(false);
  const author = place.thread[0]?.author ?? me;
  return (
    <CommentPin
      x={place.x}
      y={place.y}
      author={author}
      count={thread.comments.length}
      unread={!read && author.id !== me.id}
      resolved={thread.resolved}
      onOpenChange={() => setRead(true)}
    >
      <CommentThread {...thread} me={me} people={team} scroll className="max-h-96" />
    </CommentPin>
  );
}

function FloorPlan() {
  const [pins, setPins] = useState(places);
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  return (
    <div className="relative rounded-xl border bg-background">
      <button
        type="button"
        aria-label="Floor plan. Press to leave a comment."
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          // Pressed with the keyboard, there's no pointer to go by, so it goes in the middle.
          setDraft(
            event.detail === 0
              ? { x: 0.5, y: 0.5 }
              : {
                  x: (event.clientX - box.left) / box.width,
                  y: (event.clientY - box.top) / box.height,
                },
          );
        }}
        className="block w-full cursor-crosshair rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 640 340"
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          className="w-full text-foreground/30"
        >
          <path d="M40 40h560v260H330M270 300H40V40M250 40v90M250 190v110M250 130H140M400 40v150h80M540 190h60" />
          <path d="M270 300a60 60 0 0 1 60-60v60" strokeWidth={1.5} />
          <g fill="currentColor" stroke="none" fontSize="15" textAnchor="middle">
            <text x="145" y="90">
              Shop
            </text>
            <text x="145" y="225">
              Front desk
            </text>
            <text x="325" y="110">
              Hall
            </text>
            <text x="500" y="110">
              Garden room
            </text>
            <text x="470" y="255">
              Gallery
            </text>
          </g>
        </svg>
      </button>
      {pins.map((place) => (
        <Pinned key={place.id} place={place} />
      ))}
      {draft && (
        <CommentPin
          key={`${draft.x} ${draft.y}`}
          {...draft}
          author={me}
          open
          onOpenChange={() => setDraft(null)}
        >
          <CommentComposer
            autoFocus
            people={team}
            className="rounded-xl border bg-surface p-3"
            onCancel={() => setDraft(null)}
            onSend={(text) => {
              const id = crypto.randomUUID();
              setPins([...pins, { id, ...draft, thread: [{ id, author: me, text }] }]);
              setDraft(null);
            }}
          />
        </CommentPin>
      )}
    </div>
  );
}

function Slow() {
  const [sent, setSent] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  return (
    <div className="grid w-full max-w-md gap-3">
      <CommentComposer
        me={me}
        people={team}
        placeholder="Start a thread…"
        onSend={async (text) => {
          setTries(tries + 1);
          await new Promise((resolve) => setTimeout(resolve, 900));
          if (tries % 2 === 0) throw new Error("No connection");
          setSent([...sent, text]);
        }}
      />
      {sent.length > 0 && (
        <p className="pl-10.5 text-sm text-muted-foreground">Saved: {sent.at(-1)}</p>
      )}
    </div>
  );
}

export function CommentThreadShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Settling something"
        description="Reply, mention someone with @, react, change your own comments, then resolve it."
      >
        <Settling />
      </Demo>
      <Demo
        title="Pinned to a place"
        description="Press anywhere on the plan to leave a comment there."
        className="block"
      >
        <FloorPlan />
      </Demo>
      <Demo
        title="Long threads"
        description="The middle folds away, and the latest replies stay in view."
      >
        <CommentThread comments={long} me={me} className="max-w-md" />
      </Demo>
      <Demo
        title="Starting one"
        description="The box on its own. Here the first try fails, and what you wrote stays put."
      >
        <Slow />
      </Demo>
    </div>
  );
}
