import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BentoCard, BentoGrid } from "@/components/ui/bento-grid";

describe("BentoGrid", () => {
  it("makes the whole card a link named by its title", () => {
    render(
      <BentoGrid>
        <BentoCard title="Works offline" description="No signal needed." href="/offline" />
      </BentoGrid>,
    );
    expect(screen.getByRole("link", { name: "Works offline" })).toHaveAttribute("href", "/offline");
    expect(screen.getByRole("heading", { name: "Works offline" })).toBeInTheDocument();
  });

  it("tells the picture when it's pointed at or has the focus", async () => {
    render(
      <BentoGrid>
        <BentoCard title="Seats" href="#seats">
          {({ active }) => <p>{active ? "full" : "empty"}</p>}
        </BentoCard>
      </BentoGrid>,
    );
    const card = screen.getByRole("article");
    expect(screen.getByText("empty")).toBeInTheDocument();
    await userEvent.hover(card);
    expect(screen.getByText("full")).toBeInTheDocument();
    await userEvent.unhover(card);
    expect(screen.getByText("empty")).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByText("full")).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByText("empty")).toBeInTheDocument();
  });

  it("keeps an action usable inside a card that's a link", async () => {
    const onClick = vi.fn();
    render(
      <BentoGrid>
        <BentoCard
          title="Films"
          href="#films"
          action={
            <button type="button" onClick={onClick}>
              Book
            </button>
          }
        />
      </BentoGrid>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Book" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole("link")).not.toContainElement(screen.getByRole("button"));
  });

  it("tells every card where the light is, and only when there's one", async () => {
    const { rerender } = render(
      <BentoGrid>
        <BentoCard title="One" />
        <BentoCard title="Two" />
      </BentoGrid>,
    );
    const [one, two] = screen.getAllByRole("article");
    fireEvent.pointerMove(one as HTMLElement, { clientX: 30, clientY: 20 });
    await waitFor(() => expect(two?.style.getPropertyValue("--x")).toBe("30px"));
    rerender(
      <BentoGrid effect="none">
        <BentoCard title="Three" />
      </BentoGrid>,
    );
    expect(screen.getByRole("article").querySelector("span")).toBeNull();
  });
});
