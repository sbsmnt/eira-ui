import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PageHeader } from "@/components/ui/page-header";

let see: (isIntersecting: boolean, bottom: number) => void = () => {};

describe("PageHeader", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: unknown[]) => void) {
          see = (isIntersecting, bottom) =>
            act(() => callback([{ isIntersecting, boundingClientRect: { bottom } }]));
        }
        observe() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("has a heading, its details and its actions", () => {
    render(
      <PageHeader
        title="Catalogue"
        description="48 products"
        badge="Draft"
        actions={<button type="button">Publish</button>}
      >
        Tabs
      </PageHeader>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Catalogue" })).toBeInTheDocument();
    for (const text of ["48 products", "Draft", "Tabs"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument();
  });

  it("can be a lower heading", () => {
    render(<PageHeader title="Catalogue" titleAs="h2" />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Catalogue");
  });

  it("shows the slim bar once the title has gone off the top", async () => {
    const { container } = render(
      <PageHeader sticky title="Catalogue" actions={<button type="button">Publish</button>} />,
    );
    const bar = () => container.querySelector("[data-slot=page-header-bar]");
    expect(bar()).toBeNull();
    see(false, 900);
    expect(bar()).toBeNull();
    see(false, -10);
    expect(bar()).toHaveTextContent("Catalogue");
    expect(screen.getAllByRole("button", { name: "Publish" })).toHaveLength(2);
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    see(true, 40);
    await waitFor(() => expect(bar()).toBeNull());
  });

  it("can have fewer actions in the slim bar", () => {
    const { container } = render(
      <PageHeader sticky title="Catalogue" actions="Share and publish" stickyActions="Publish" />,
    );
    see(false, -10);
    expect(container.querySelector("[data-slot=page-header-bar]")).toHaveTextContent(
      "CataloguePublish",
    );
  });
});
