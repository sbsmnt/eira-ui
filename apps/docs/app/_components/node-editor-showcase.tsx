"use client";

import { Button } from "@eira/ui/components/button";
import { Input } from "@eira/ui/components/input";
import { type EditorEdge, type EditorNode, NodeEditor } from "@eira/ui/components/node-editor";
import {
  CalendarDays,
  Clock,
  Database,
  Filter,
  Image,
  Mail,
  MessageSquare,
  Play,
  Plus,
  Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

const steps: EditorNode[] = [
  {
    id: "booking",
    title: "New booking",
    icon: <CalendarDays />,
    x: 0,
    y: 60,
    outputs: [
      { id: "guest", label: "Guest", color: "var(--chart-1)" },
      { id: "date", label: "Date", color: "var(--chart-3)" },
    ],
  },
  {
    id: "size",
    title: "Over six people?",
    icon: <Filter />,
    x: 280,
    y: 0,
    inputs: [{ id: "in", label: "Guest", color: "var(--chart-1)" }],
    outputs: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
  },
  {
    id: "wait",
    title: "Wait",
    icon: <Clock />,
    x: 280,
    y: 180,
    inputs: [{ id: "until", label: "Until", color: "var(--chart-3)" }],
    outputs: [{ id: "then", label: "Then" }],
  },
  {
    id: "call",
    title: "Tell the kitchen",
    icon: <MessageSquare />,
    x: 560,
    y: 0,
    inputs: [{ id: "in", label: "When", multiple: true }],
  },
  {
    id: "mail",
    title: "Send a reminder",
    icon: <Mail />,
    x: 560,
    y: 140,
    inputs: [{ id: "in", label: "When", multiple: true }],
  },
];

const lines: EditorEdge[] = [
  { id: "1", source: "booking", sourcePort: "guest", target: "size", targetPort: "in" },
  { id: "2", source: "booking", sourcePort: "date", target: "wait", targetPort: "until" },
  { id: "3", source: "size", sourcePort: "yes", target: "call", targetPort: "in" },
  { id: "4", source: "wait", sourcePort: "then", target: "mail", targetPort: "in" },
];

function Automation() {
  const [nodes, setNodes] = useState(steps);
  const [subject, setSubject] = useState("See you tomorrow");
  return (
    <div className="grid gap-3">
      <NodeEditor
        nodes={nodes}
        onNodesChange={setNodes}
        defaultEdges={lines}
        label="Booking automation"
        className="h-120"
        renderNode={({ id }) =>
          id === "mail" ? (
            <Input
              size="sm"
              aria-label="Subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
          ) : id === "wait" ? (
            <p className="text-xs text-muted-foreground">The day before, at 18:00</p>
          ) : null
        }
      />
      <Button
        size="sm"
        variant="outline"
        className="justify-self-start"
        onClick={() =>
          setNodes([
            ...nodes,
            {
              id: crypto.randomUUID(),
              title: "Send a text",
              icon: <MessageSquare />,
              x: 280 + (nodes.length % 4) * 30,
              y: 300 + (nodes.length % 4) * 20,
              inputs: [{ id: "in", label: "When", multiple: true }],
              outputs: [{ id: "then", label: "Then" }],
            },
          ])
        }
      >
        <Plus /> Add a step
      </Button>
    </div>
  );
}

const pipeline: EditorNode[] = [
  {
    id: "upload",
    title: "Photo",
    icon: <Upload />,
    x: 0,
    y: 50,
    width: 160,
    outputs: [{ id: "out", label: "File" }],
  },
  {
    id: "small",
    title: "Small copy",
    icon: <Image />,
    x: 230,
    y: 0,
    width: 160,
    inputs: [{ id: "in", label: "File" }],
    outputs: [{ id: "out", label: "Photo" }],
  },
  {
    id: "large",
    title: "Large copy",
    icon: <Image />,
    x: 230,
    y: 110,
    width: 160,
    inputs: [{ id: "in", label: "File" }],
    outputs: [{ id: "out", label: "Photo" }],
  },
  {
    id: "save",
    title: "Save",
    icon: <Database />,
    x: 460,
    y: 50,
    width: 160,
    inputs: [{ id: "in", label: "Photos", multiple: true }],
  },
];

const pipes: EditorEdge[] = [
  { id: "1", source: "upload", sourcePort: "out", target: "small", targetPort: "in" },
  { id: "2", source: "upload", sourcePort: "out", target: "large", targetPort: "in" },
  { id: "3", source: "small", sourcePort: "out", target: "save", targetPort: "in" },
  { id: "4", source: "large", sourcePort: "out", target: "save", targetPort: "in" },
];

/** Which nodes are running at each step, and how the ones before them went. */
const order = [["upload"], ["small", "large"], ["save"]];

function Running() {
  const [step, setStep] = useState(-1);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const busy = step >= 0 && step < order.length;
  const run = () => {
    clearInterval(timer.current);
    setStep(0);
    timer.current = setInterval(
      () =>
        setStep((now) => {
          if (now + 1 >= order.length) clearInterval(timer.current);
          return now + 1;
        }),
      1400,
    );
  };
  const stepOf = (id: string) => order.findIndex((each) => each.includes(id));
  return (
    <div className="grid gap-3">
      <NodeEditor
        readOnly
        label="Photo pipeline"
        className="h-72"
        nodes={pipeline.map((node) => ({
          ...node,
          status:
            step < stepOf(node.id) ? undefined : step === stepOf(node.id) ? "running" : "done",
        }))}
        edges={pipes.map((edge) => ({ ...edge, flowing: stepOf(edge.target) === step }))}
      />
      <Button size="sm" className="justify-self-start" loading={busy} onClick={run}>
        <Play /> Run
      </Button>
    </div>
  );
}

/** How many scenes there are at each point of the story. */
const acts = [1, 2, 3, 2, 1];

const scenes: EditorNode[] = acts.flatMap((count, act) =>
  Array.from({ length: count }, (_, index) => ({
    id: `${act}-${index}`,
    title: act === 0 ? "Beginning" : act === 4 ? "Ending" : `Scene ${act}${"abc"[index]}`,
    x: act * 240,
    y: (index - (count - 1) / 2) * 130,
    width: 160,
    inputs: act > 0 ? [{ id: "in", label: "From", multiple: true }] : [],
    outputs: act < 4 ? [{ id: "out", label: "To" }] : [],
  })),
);

const turns: EditorEdge[] = [
  ["0-0", "1-0"],
  ["0-0", "1-1"],
  ["1-0", "2-0"],
  ["1-0", "2-1"],
  ["1-1", "2-1"],
  ["1-1", "2-2"],
  ["2-0", "3-0"],
  ["2-1", "3-0"],
  ["2-2", "3-1"],
  ["3-0", "4-0"],
  ["3-1", "4-0"],
  // Back to try again.
  ["3-1", "1-1"],
].map(([source = "", target = ""]) => ({
  id: `${source} ${target}`,
  source,
  sourcePort: "out",
  target,
  targetPort: "in",
}));

export function NodeEditorShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="An automation"
        description="Move the steps, and drag from one port to another to join them. What's inside a step still works."
        className="block"
      >
        <Automation />
      </Demo>
      <Demo
        title="Watching it run"
        description="Each node says how it's going, and dots run along the lines that are busy."
        className="block"
      >
        <Running />
      </Demo>
      <Demo
        title="Something bigger"
        description="With a map in the corner to get around. These lines can go round in a circle."
        className="block"
      >
        <NodeEditor
          minimap
          loops
          defaultNodes={scenes}
          defaultEdges={turns}
          label="Scenes of a story"
          className="h-96"
        />
      </Demo>
    </div>
  );
}
