import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Bubble, BubbleGroup, BubbleList, BubbleTyping } from "./bubble";
import { CodeBlock } from "./code-block";
import { formatDuration, Trace, TraceStep, TraceStepContent } from "./trace";

describe("CodeBlock", () => {
  it("shows the code with its title, line numbers and marked lines", () => {
    render(
      <CodeBlock
        code={"const a = 1;\nconst b = 2;\n"}
        lang="ts"
        title="math.ts"
        showLineNumbers
        highlightLines={[2]}
      />,
    );
    expect(screen.getByText("math.ts")).toBeInTheDocument();
    const lines = document.querySelectorAll("[data-line]");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toHaveAttribute("data-highlighted");
    expect(lines[0]).not.toHaveAttribute("data-highlighted");
    expect(document.querySelector("code")).toHaveTextContent("1const a = 1;2const b = 2;");
  });

  it("highlights with Shiki once it has loaded", async () => {
    render(<CodeBlock code="const answer = 42;" lang="ts" />);
    await waitFor(() => expect(document.querySelector("[data-line] span[style]")).not.toBeNull(), {
      timeout: 5000,
    });
    const styled = document.querySelector<HTMLElement>("[data-line] span[style]");
    expect(styled?.style.getPropertyValue("--shiki-light")).toMatch(/^#/);
    expect(styled?.style.getPropertyValue("--shiki-dark")).toMatch(/^#/);
  });

  it("copies the code", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    render(<CodeBlock code={"pnpm add motion\n"} lang="bash" />);
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledWith("pnpm add motion");
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
  });

  it("folds long code behind a button", async () => {
    const user = userEvent.setup();
    const code = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`).join("\n");
    render(<CodeBlock code={code} maxLines={5} />);
    const toggle = screen.getByRole("button", { name: "Show all 30 lines" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});

describe("Bubble", () => {
  it("groups messages by sender in a live log", () => {
    render(
      <BubbleList aria-label="Conversation">
        <BubbleGroup from="assistant" name="Eira" time="09:41">
          <Bubble>Hello</Bubble>
        </BubbleGroup>
        <BubbleGroup from="user" status="Read">
          <Bubble>Hi</Bubble>
          <Bubble streaming>Typing this…</Bubble>
        </BubbleGroup>
        <BubbleGroup from="assistant">
          <BubbleTyping />
        </BubbleGroup>
      </BubbleList>,
    );
    const log = screen.getByRole("log", { name: "Conversation" });
    expect(log).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("Eira")).toBeInTheDocument();
    expect(screen.getByText("Read")).toBeInTheDocument();
    expect(screen.getByText("Hi").closest("[data-slot=bubble]")).toHaveAttribute(
      "data-from",
      "user",
    );
    expect(screen.getByText("Typing this…")).toHaveAttribute("data-streaming");
    expect(screen.getByRole("status", { name: "Typing" })).toBeInTheDocument();
  });
});

describe("Trace", () => {
  it("summarises the run and folds its steps", async () => {
    const user = userEvent.setup();
    render(
      <Trace status="done" duration={8200}>
        <TraceStep kind="thinking" title="Planning" duration={1200} />
        <TraceStep kind="search" title="Searched" duration={340}>
          <TraceStepContent>12 results</TraceStepContent>
        </TraceStep>
        <TraceStep kind="edit" title="Editing" status="error" />
      </Trace>,
    );
    const header = screen.getByRole("button", { name: /Worked for 8\.2s/ });
    expect(header).toHaveTextContent("3 steps");
    expect(screen.getByText("1.2s")).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();

    const step = screen.getByRole("button", { name: /Searched/ });
    expect(screen.queryByText("12 results")).toBeNull();
    await user.click(step);
    expect(screen.getByText("12 results")).toBeInTheDocument();

    await user.click(header);
    expect(header).toHaveAttribute("aria-expanded", "false");
  });

  it("says when it's still working", () => {
    render(
      <Trace status="running">
        <TraceStep title="Reading files" status="running" />
      </Trace>,
    );
    expect(screen.getByRole("button", { name: /Working…/ })).toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });

  it("formats durations", () => {
    expect(formatDuration(820)).toBe("820ms");
    expect(formatDuration(8200)).toBe("8.2s");
    expect(formatDuration(65000)).toBe("1m 05s");
  });
});
