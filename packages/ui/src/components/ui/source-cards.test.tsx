import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChatMarkdown } from "@/components/ui/chat-thread";
import {
  type Source,
  SourceCards,
  SourceCitation,
  SourceStack,
  Sources,
} from "@/components/ui/source-cards";

const sources: Source[] = [
  { title: "First", url: "https://www.one.example/a", quote: "The very words." },
  { title: "Second", url: "https://two.example/b", site: "Two" },
  { title: "Third", url: "https://two.example/c", site: "Two", description: "About three" },
  { title: "Fourth", url: "javascript:alert(1)", site: "Bad" },
  { title: "Fifth", url: "https://five.example" },
];
const card = (title: string) =>
  [...document.querySelectorAll("[data-slot=source-card]")].find((each) =>
    each.textContent?.includes(title),
  );

describe("SourceCitation", () => {
  it("links to its source, and previews the passage on focus with its card lit", async () => {
    render(
      <Sources sources={sources}>
        <SourceCitation source={1} />
        <SourceCards />
      </Sources>,
    );
    const citation = screen.getByRole("link", { name: "Source 1: First" });
    expect(citation).toHaveAttribute("href", "https://www.one.example/a");
    expect(citation).toHaveAttribute("rel", "noreferrer");
    await userEvent.tab();
    expect(citation).toHaveFocus();
    expect(await screen.findByText("The very words.")).toBeInTheDocument();
    expect(card("First")).toHaveAttribute("data-active");
    expect(card("Second")).not.toHaveAttribute("data-active");
  });

  it("pages through several sources from the keyboard", async () => {
    render(
      <Sources sources={sources}>
        <SourceCitation source={[2, 3]} variant="site" />
        <SourceCards />
      </Sources>,
    );
    const citation = screen.getByRole("button", { name: "Sources 2 and 3" });
    expect(citation).toHaveTextContent("Two+1");
    citation.focus();
    await userEvent.keyboard("{Enter}");
    const preview = await screen.findByRole("dialog", { name: "Sources 2 and 3" });
    expect(within(preview).getByRole("link")).toHaveTextContent("Second");
    expect(card("Second")).toHaveAttribute("data-active");
    await waitFor(() => expect(preview).toContainElement(document.activeElement as HTMLElement));
    await userEvent.keyboard("{ArrowRight}");
    expect(within(preview).getByRole("link")).toHaveTextContent("Third");
    expect(within(preview).getByText("2 of 2")).toBeInTheDocument();
    expect(card("Third")).toHaveAttribute("data-active");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(citation).toHaveFocus());
    expect(citation).toHaveAttribute("aria-expanded", "false");
    expect(card("Third")).not.toHaveAttribute("data-active");
  });

  it("opens on hover without moving the focus, and stays open once clicked", async () => {
    render(
      <Sources sources={sources}>
        <SourceCitation source={[1, 2]} />
      </Sources>,
    );
    const citation = screen.getByRole("button");
    await userEvent.hover(citation);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    await userEvent.click(citation);
    await userEvent.unhover(citation);
    await new Promise((done) => setTimeout(done, 350));
    expect(citation).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(citation);
    expect(citation).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves out sources that don't exist", () => {
    render(
      <Sources sources={sources}>
        <SourceCitation source={9} />
        <SourceCitation source={[1, 9]} />
      </Sources>,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("stands in for Chat Thread's own citations", () => {
    render(
      <Sources sources={sources}>
        <ChatMarkdown
          sources={sources}
          renderCitation={({ number }) => <SourceCitation source={number} />}
        >
          It is so [2].
        </ChatMarkdown>
      </Sources>,
    );
    expect(screen.getByRole("link", { name: "Source 2: Second" })).toHaveAttribute(
      "data-slot",
      "source-citation",
    );
  });
});

describe("SourceCards", () => {
  it("lights up the citation when its card is pointed at", async () => {
    render(
      <Sources sources={sources}>
        <SourceCitation source={2} />
        <SourceCards />
      </Sources>,
    );
    const citation = screen.getByRole("link", { name: "Source 2: Second" });
    await userEvent.hover(card("Second") as Element);
    expect(citation).toHaveAttribute("data-active");
    await userEvent.unhover(card("Second") as Element);
    expect(citation).not.toHaveAttribute("data-active");
  });

  it("shows the domain, and drops addresses that aren't links", () => {
    render(
      <Sources sources={sources}>
        <SourceCards />
      </Sources>,
    );
    expect(card("First")).toHaveTextContent("one.example");
    expect(card("Fourth")).not.toHaveAttribute("href");
  });

  it("folds a long list", async () => {
    render(
      <Sources sources={sources}>
        <SourceCards layout="list" max={2} />
      </Sources>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Show all 5" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });

  it("holds places while searching", () => {
    const { rerender } = render(
      <Sources sources={[]}>
        <SourceCards loading />
      </Sources>,
    );
    expect(document.querySelectorAll("[data-slot=source-placeholder]")).toHaveLength(3);
    expect(screen.getByRole("status")).toHaveTextContent("Searching for sources");
    rerender(
      <Sources sources={[]}>
        <SourceCards />
      </Sources>,
    );
    expect(screen.queryByText("Sources")).not.toBeInTheDocument();
  });

  it("lets you open a source your own way", async () => {
    const onOpen = vi.fn((_: Source, event: React.MouseEvent) => event.preventDefault());
    render(
      <Sources sources={sources} onOpen={onOpen}>
        <SourceCards />
      </Sources>,
    );
    await userEvent.click(card("Second") as Element);
    expect(onOpen.mock.calls[0]?.[0]).toBe(sources[1]);
  });
});

describe("SourceStack", () => {
  it("marks each site once and opens the list", async () => {
    render(
      <Sources sources={sources.slice(0, 3)}>
        <SourceStack />
      </Sources>,
    );
    const pill = screen.getByRole("button", { name: "3 sources" });
    expect(pill.querySelectorAll("[data-slot=source-mark]")).toHaveLength(2);
    await userEvent.click(pill);
    expect(await screen.findAllByRole("listitem")).toHaveLength(3);
  });
});
