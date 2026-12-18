import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TokenUsage } from "@/components/ui/token-usage";

const root = () => document.querySelector("[data-slot=token-usage]");

describe("TokenUsage", () => {
  it("says how full it is, and opens the details", async () => {
    render(<TokenUsage max={200_000} used={42_000} locale="en" />);
    const button = screen.getByRole("button", { name: "Context: 42K of 200K tokens used, 21%" });
    await userEvent.click(button);
    const items = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(items).toEqual(["Used42K", "Free158K"]);
  });

  it("adds up its parts, and names what they leave out", () => {
    const parts = [
      { name: "Files", tokens: 30_000 },
      { name: "Messages", tokens: 10_000 },
    ];
    const { rerender } = render(
      <TokenUsage variant="card" max={100_000} parts={parts} locale="en" />,
    );
    const items = () => screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(items()).toEqual(["Files30K", "Messages10K", "Free60K"]);
    rerender(<TokenUsage variant="card" max={100_000} used={45_000} parts={parts} locale="en" />);
    expect(items()).toEqual(["Files30K", "Messages10K", "Other5K", "Free55K"]);
  });

  it("warns as it fills", () => {
    const { rerender } = render(<TokenUsage max={100} used={74} />);
    expect(root()).toHaveAttribute("data-level", "ok");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<TokenUsage max={100} used={75} />);
    expect(screen.getByRole("status")).toHaveTextContent("Context: filling up");
    rerender(<TokenUsage max={100} used={90} />);
    expect(screen.getByRole("status")).toHaveTextContent("Context: almost full");
    rerender(<TokenUsage max={100} used={120} />);
    expect(root()).toHaveAttribute("data-level", "over");
    rerender(<TokenUsage max={100} used={60} warnAt={0.5} />);
    expect(root()).toHaveAttribute("data-level", "warn");
  });

  it("doesn't round up to full", () => {
    render(<TokenUsage max={1000} used={999} locale="en" />);
    expect(screen.getByRole("button")).toHaveTextContent("99%");
  });

  it("shows the cost, with more decimals when it's tiny, and what's put inside", () => {
    const { rerender } = render(
      <TokenUsage variant="card" max={100} used={1} cost={0.0042} locale="en">
        <button type="button">Summarise</button>
      </TokenUsage>,
    );
    expect(screen.getByText("$0.0042")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Summarise" })).toBeInTheDocument();
    rerender(<TokenUsage variant="card" max={0} used={0} cost={1.5} locale="en" />);
    expect(screen.getByText("$1.50")).toBeInTheDocument();
    expect(document.body.innerHTML).not.toContain("NaN");
  });
});
