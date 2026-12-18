import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PricingComparison, type PricingPlan, PricingTable } from "@/components/ui/pricing-table";

const team: PricingPlan = { id: "team", name: "Team", price: { monthly: 12, yearly: 120 } };
const studio: PricingPlan = { id: "studio", name: "Studio", price: { monthly: 29, yearly: 295 } };
const plan = (name: string) =>
  screen.getByRole("heading", { name }).closest("[data-slot=pricing-plan]") as HTMLElement;

describe("PricingTable", () => {
  it("shows a year's price by the month, with what the year comes to", async () => {
    const onPeriodChange = vi.fn();
    render(<PricingTable plans={[team, studio]} currency="EUR" onPeriodChange={onPeriodChange} />);
    expect(plan("Team")).toHaveTextContent("€12");
    expect(plan("Team")).toHaveTextContent("Billed monthly");
    await userEvent.click(screen.getByRole("radio", { name: /Yearly/ }));
    expect(onPeriodChange).toHaveBeenCalledWith("yearly");
    expect(within(plan("Team")).getByText("€10")).toBeInTheDocument();
    expect(plan("Team")).toHaveTextContent("€120 billed yearly");
    expect(within(plan("Studio")).getByText("€24.58")).toBeInTheDocument();
  });

  it("never promises more than it saves", () => {
    const { rerender } = render(<PricingTable plans={[team]} currency="EUR" />);
    expect(screen.getByText("Save 16%")).toBeInTheDocument();
    rerender(<PricingTable plans={[team, studio]} currency="EUR" />);
    expect(screen.getByText("Save up to 16%")).toBeInTheDocument();
  });

  it("has no switch when there's nothing to switch", () => {
    render(
      <PricingTable
        currency="EUR"
        plans={[
          { id: "a", name: "A", price: 5 },
          { id: "b", name: "B", price: "Let's talk" },
        ]}
      />,
    );
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText("Let's talk")).toBeInTheDocument();
  });

  it("says which plan was picked, and how it's paid", async () => {
    const onSelect = vi.fn();
    render(
      <PricingTable plans={[team]} currency="EUR" defaultPeriod="yearly" onSelect={onSelect} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Choose Team" }));
    expect(onSelect).toHaveBeenCalledWith(team, "yearly");
  });

  it("marks the plan they have, and links the others", () => {
    render(
      <PricingTable
        currency="EUR"
        currentPlan="team"
        plans={[team, { ...studio, href: "/studio", action: "Upgrade" }]}
      />,
    );
    expect(screen.getByRole("button", { name: "Your plan" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "Upgrade" })).toHaveAttribute("href", "/studio");
  });

  it("says in words what a plan doesn't have", () => {
    render(
      <PricingTable
        currency="EUR"
        plans={[{ ...team, features: ["Files", { label: "Guests", included: false }] }]}
      />,
    );
    const [files, guests] = within(plan("Team")).getAllByRole("listitem");
    expect(files).toHaveTextContent(/^Files$/);
    expect(guests).toHaveTextContent("Not included: Guests");
  });
});

describe("PricingComparison", () => {
  it("has a cell for every plan, with a word for each mark", () => {
    render(
      <PricingComparison
        plans={[team, studio]}
        groups={[
          {
            title: "Work",
            features: [
              { label: "Files", values: { team: "1 GB", studio: "1 TB" } },
              { label: "Guests", values: { studio: true } },
            ],
          },
        ]}
      />,
    );
    const cells = (name: string) =>
      within(screen.getByRole("row", { name: new RegExp(`^${name}`) }))
        .getAllByRole("cell")
        .map((cell) => cell.textContent);
    expect(cells("Files")).toEqual(["1 GB", "1 TB"]);
    expect(cells("Guests")).toEqual(["Not included", "Included"]);
  });
});
