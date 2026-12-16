"use client";

import { Button } from "@eira/ui/components/button";
import { CodeBlock } from "@eira/ui/components/code-block";
import {
  Trace,
  type TraceKind,
  type TraceStatus,
  TraceStep,
  TraceStepContent,
} from "@eira/ui/components/trace";
import { RotateCcw } from "lucide-react";
import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

type PlannedStep = {
  kind: TraceKind;
  title: string;
  description?: string;
  /** How long the step runs in the demo, in milliseconds. */
  takes: number;
  content?: React.ReactNode;
};

const plan: PlannedStep[] = [
  { kind: "thinking", title: "Planning the change", takes: 1300 },
  {
    kind: "search",
    title: "Searched the code",
    description: "“theme”",
    takes: 900,
    content: (
      <TraceStepContent>
        <p>6 matches in 3 files</p>
        <ul className="grid gap-0.5 font-mono text-xs">
          <li>app/layout.tsx</li>
          <li>app/_components/theme-toggle.tsx</li>
          <li>styles/eira.css</li>
        </ul>
      </TraceStepContent>
    ),
  },
  {
    kind: "read",
    title: "Read",
    description: "theme-toggle.tsx",
    takes: 700,
  },
  {
    kind: "edit",
    title: "Edited",
    description: "settings/page.tsx",
    takes: 1600,
    content: (
      <TraceStepContent>
        <CodeBlock
          lang="tsx"
          title="settings/page.tsx"
          showLineNumbers
          highlightLines={[4, 5, 6]}
          code={`<Field>
  <FieldLabel>Appearance</FieldLabel>
  <ThemeToggle />
  <FieldDescription>
    Follows your system until you pick one.
  </FieldDescription>
</Field>`}
        />
      </TraceStepContent>
    ),
  },
  {
    kind: "terminal",
    title: "Ran the tests",
    description: "pnpm test",
    takes: 1500,
    content: (
      <TraceStepContent>
        <CodeBlock
          lang="bash"
          hideHeader
          code={"✓ settings/page.test.tsx (4 tests)\n\nTests  4 passed (4)\nDuration  1.42s"}
        />
      </TraceStepContent>
    ),
  },
  {
    kind: "answer",
    title: "Wrote the answer",
    takes: 800,
  },
];

/** Plays the plan step by step, as an agent run would stream in, once `start` is true. */
function useSimulatedRun(run: number, start: boolean) {
  const [reached, setReached] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new `run` number restarts the demo
  useEffect(() => {
    setReached(0);
    if (!start) return;
    let step = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      step += 1;
      setReached(step);
      if (step <= plan.length) timer = setTimeout(next, plan[step - 1]?.takes ?? 0);
    };
    timer = setTimeout(next, 400);
    return () => clearTimeout(timer);
  }, [run, start]);
  return reached;
}

function LiveRun() {
  const [run, setRun] = useState(0);
  // Play the first run when the demo scrolls into view, not on page load.
  const container = useRef<HTMLDivElement>(null);
  const inView = useInView(container, { once: true, amount: 0.4 });
  // `reached` counts the steps that have started; the last one started is still running.
  const reached = useSimulatedRun(run, inView);
  const finished = reached > plan.length;
  const status: TraceStatus = reached === 0 ? "pending" : finished ? "done" : "running";
  const total = plan.reduce((sum, step) => sum + step.takes, 0);

  return (
    <div ref={container} className="grid w-full gap-4">
      <Trace status={status} duration={total}>
        {plan.slice(0, Math.min(reached, plan.length)).map((step, index) => {
          const done = index < reached - 1 || finished;
          return (
            <TraceStep
              key={step.title + step.description}
              kind={step.kind}
              title={step.title}
              description={step.description}
              status={done ? "done" : "running"}
              duration={done ? step.takes : undefined}
            >
              {step.content}
            </TraceStep>
          );
        })}
      </Trace>
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => setRun((n) => n + 1)}
        disabled={!finished}
      >
        <RotateCcw /> Replay
      </Button>
    </div>
  );
}

export function TraceShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="A live run"
        description="Steps slide in as they start; the running one shimmers and spins a ring round its icon, and the line to the next step draws down when it finishes. Open the edit or test steps to see their details."
        className="block"
      >
        <LiveRun />
      </Demo>
      <Demo
        title="Finished, with an error"
        description="A failed step turns red with a warning icon; steps that never ran wait with a dashed outline. Click the summary to fold the steps away."
        className="block"
      >
        <Trace status="error" duration={4100}>
          <TraceStep kind="thinking" title="Planning the migration" duration={900} />
          <TraceStep
            kind="tool"
            title="Called"
            description="db.migrate"
            duration={3200}
            status="error"
            defaultOpen
          >
            <TraceStepContent>
              <CodeBlock
                lang="text"
                hideHeader
                code={'error: column "theme" of relation "users" already exists'}
                wrap
              />
            </TraceStepContent>
          </TraceStep>
          <TraceStep kind="terminal" title="Run the tests" status="pending" />
        </Trace>
      </Demo>
    </div>
  );
}
