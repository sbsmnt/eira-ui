import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Sparkline } from "@/components/ui/sparkline";

const root = (container: HTMLElement) =>
  container.querySelector("[data-slot=sparkline]") as HTMLElement;

describe("Sparkline", () => {
  it("sums itself up for screen readers when it has a label, and hides when it doesn't", () => {
    const { container, rerender } = render(<Sparkline data={[3, 1, 9, 5]} label="Orders" />);
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Orders: from 3 to 5, lowest 1, highest 9",
    );
    rerender(<Sparkline data={[3, 1]} />);
    expect(root(container)).toHaveAttribute("aria-hidden", "true");
  });

  it("colours a rise and a fall", () => {
    const { container, rerender } = render(<Sparkline tone="auto" data={[1, 2]} />);
    expect(root(container)).toHaveClass("text-emerald-500");
    rerender(<Sparkline tone="auto" data={[2, 1]} />);
    expect(root(container)).toHaveClass("text-destructive");
    rerender(<Sparkline tone="auto" data={[2, 2]} />);
    expect(root(container)).toHaveClass("text-muted-foreground");
  });

  it("draws a bar for each value, the negative ones below zero", () => {
    const { container } = render(<Sparkline variant="bar" data={[4, -4]} />);
    const bars = root(container).querySelectorAll<HTMLElement>("span");
    expect(bars).toHaveLength(2);
    expect(bars[0]?.style.top).toBe("0%");
    expect(bars[1]?.style.top).toBe("50%");
    expect(bars[1]).toHaveAttribute("data-negative");
  });

  it("reads out each point with the arrow keys", async () => {
    render(
      <Sparkline
        data={[10, 20, 30]}
        pointLabels={["Mon", "Tue", "Wed"]}
        label="Visits"
        interactive
      />,
    );
    const group = screen.getByRole("group", { name: /^Visits/ });
    await userEvent.tab();
    expect(group).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("status")).toHaveTextContent("Wed: 30");
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("status")).toHaveTextContent("Tue: 20");
    await userEvent.keyboard("{Home}{ArrowLeft}");
    expect(screen.getByRole("status")).toHaveTextContent("Mon: 10");
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("copes with no data, one point and a flat line", () => {
    const { container, rerender } = render(<Sparkline data={[]} label="Empty" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Empty: no data");
    for (const data of [[5], [5, 5, 5]])
      for (const smooth of [true, false]) {
        rerender(<Sparkline data={data} smooth={smooth} />);
        expect(container.innerHTML).not.toContain("NaN");
      }
  });
});
