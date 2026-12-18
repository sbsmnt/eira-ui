import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { confetti } from "@/components/ui/confetti";
import { OnboardingChecklist } from "@/components/ui/onboarding-checklist";

vi.mock("@/components/ui/confetti", () => ({ confetti: vi.fn() }));

const make = (...done: string[]) =>
  ["photo", "team", "project"].map((id) => ({
    id,
    title: `Add ${id}`,
    description: `About ${id}`,
    done: done.includes(id),
  }));

describe("OnboardingChecklist", () => {
  beforeEach(() => vi.mocked(confetti).mockClear());

  it("opens the first step that isn't done", () => {
    render(<OnboardingChecklist steps={make("photo")} />);
    expect(screen.getByRole("button", { name: /Get started/ })).toHaveTextContent("1 of 3 done");
    expect(screen.getByRole("button", { name: "Add photo, done" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByText("About team")).toBeInTheDocument();
    expect(screen.queryByText("About photo")).toBeNull();
  });

  it("moves on when the open step is done", async () => {
    const { rerender } = render(<OnboardingChecklist steps={make()} />);
    rerender(<OnboardingChecklist steps={make("photo")} />);
    expect(await screen.findByText("About team")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("About photo")).toBeNull());
  });

  it("stays on the step being read when another is done", async () => {
    const { rerender } = render(<OnboardingChecklist steps={make()} />);
    await userEvent.click(screen.getByRole("button", { name: "Add project" }));
    rerender(<OnboardingChecklist steps={make("photo")} />);
    expect(screen.getByRole("button", { name: "Add project" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("celebrates when the last one is done, and not before", async () => {
    const { rerender } = render(<OnboardingChecklist steps={make("photo", "team")} />);
    expect(confetti).not.toHaveBeenCalled();
    rerender(<OnboardingChecklist steps={make("photo", "team", "project")} />);
    expect(confetti).toHaveBeenCalledOnce();
    expect(screen.getByText("You're all set. Enjoy!")).toBeInTheDocument();
    expect(screen.getByText("All done")).toBeInTheDocument();
  });

  it("doesn't celebrate again on the next visit", () => {
    render(<OnboardingChecklist steps={make("photo", "team", "project")} />);
    expect(confetti).not.toHaveBeenCalled();
  });

  it("can be ticked by hand, and keeps the focus at the end", async () => {
    function App() {
      const [done, setDone] = React.useState(["photo", "team"]);
      return (
        <OnboardingChecklist
          steps={make(...done)}
          onDoneChange={(id, on) => setDone(on ? [...done, id] : done.filter((x) => x !== id))}
        />
      );
    }
    render(<App />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Add team" }));
    expect(screen.getByRole("checkbox", { name: "Add team" })).not.toBeChecked();
    await userEvent.click(screen.getByRole("checkbox", { name: "Add team" }));
    const last = screen.getByRole("checkbox", { name: "Add project" });
    act(() => last.focus());
    await userEvent.keyboard(" ");
    expect(screen.getByRole("button", { name: /Get started/ })).toHaveFocus();
  });

  it("folds away, and can be put away at the end", async () => {
    const onDismiss = vi.fn();
    render(<OnboardingChecklist steps={make("photo", "team", "project")} onDismiss={onDismiss} />);
    await userEvent.click(screen.getByRole("button", { name: "Hide this list" }));
    expect(onDismiss).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole("button", { name: /Get started/ }));
    await waitFor(() => expect(screen.queryByText("You're all set. Enjoy!")).toBeNull());
  });
});
