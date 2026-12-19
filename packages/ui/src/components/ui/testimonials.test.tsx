import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { describe, expect, it } from "vitest";
import { type Testimonial, Testimonials } from "@/components/ui/testimonials";

const people: Testimonial[] = ["Ana Prata", "Tom Reis", "Mei Tanaka", "Omar Haddad"].map(
  (name, index) => ({ id: name, name, quote: `Quote ${index + 1}`, rating: 4.5 }),
);

describe("Testimonials", () => {
  it("shows quotes with who said them", () => {
    render(<Testimonials label="Guests" testimonials={people} />);
    const region = screen.getByRole("region", { name: "Guests" });
    const figures = within(region).getAllByRole("figure");
    expect(figures).toHaveLength(4);
    expect(figures[0]).toHaveTextContent("Quote 1");
    expect(figures[0]).toHaveTextContent("Ana Prata");
    expect(
      within(figures[0] as HTMLElement).getByRole("img", { name: "Rating: 4.5 out of 5 stars" }),
    ).toBeInTheDocument();
  });

  it("keeps the rest behind a button, and moves the focus to them", async () => {
    render(<Testimonials label="Guests" testimonials={people} limit={2} />);
    expect(screen.queryByText("Quote 3")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show 2 more" }));
    expect(screen.getByText("Quote 4")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Quote 3").closest("li")).toHaveFocus());
  });

  it("has everyone somewhere in the rows, once", () => {
    render(
      <MotionConfig reducedMotion="always">
        <Testimonials label="Guests" layout="rows" testimonials={people} />
      </MotionConfig>,
    );
    const first = screen.getByRole("region", { name: "Guests, 1 of 2" });
    const second = screen.getByRole("region", { name: "Guests, 2 of 2" });
    expect(first).toHaveTextContent("Quote 1");
    expect(first).toHaveTextContent("Quote 3");
    expect(second).toHaveTextContent("Quote 2");
    expect(second).toHaveTextContent("Quote 4");
    expect(screen.getAllByRole("figure")).toHaveLength(4);
  });

  it("shows one at a time in the spotlight", async () => {
    render(<Testimonials label="Guests" layout="spotlight" testimonials={people} />);
    expect(screen.getByRole("figure")).toHaveTextContent("Quote 1");
    await userEvent.click(screen.getByRole("button", { name: "Mei Tanaka" }));
    await waitFor(() => expect(screen.getByRole("figure")).toHaveTextContent("Quote 3"));
    expect(screen.getByRole("button", { name: "Mei Tanaka" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("moves on by itself until someone chooses", async () => {
    render(<Testimonials label="Guests" layout="spotlight" testimonials={people} every={0.1} />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Tom Reis" })).toHaveAttribute(
        "aria-pressed",
        "true",
      ),
    );
    const last = screen.getByRole("button", { name: "Omar Haddad" });
    await userEvent.click(last);
    await userEvent.unhover(last);
    last.blur();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(last).toHaveAttribute("aria-pressed", "true");
  });
});
