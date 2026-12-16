import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AspectRatio } from "./aspect-ratio";
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "./carousel";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./collapsible";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "./resizable";

describe("Collapsible", () => {
  it("shows its content when opened and hides it again once folded", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Collapsible onOpenChange={onOpenChange}>
        <CollapsibleTrigger>
          Advanced <CollapsibleChevron />
        </CollapsibleTrigger>
        <CollapsibleContent>Cache size</CollapsibleContent>
      </Collapsible>,
    );
    const trigger = screen.getByRole("button", { name: "Advanced" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Cache size")).not.toBeVisible();
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await waitFor(() => expect(screen.getByText("Cache size")).toBeVisible());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    await user.click(trigger);
    await waitFor(() => expect(screen.queryByText("Cache size")).not.toBeVisible());
  });
});

describe("AspectRatio", () => {
  it("sets the ratio as a CSS aspect ratio", () => {
    render(<AspectRatio ratio={16 / 9} data-testid="frame" />);
    expect(screen.getByTestId("frame").style.aspectRatio).toMatch(/^1\.777/);
  });
});

describe("Resizable", () => {
  it("renders panels with a keyboard-focusable separator", () => {
    render(
      <div style={{ width: 600, height: 200 }}>
        <ResizablePanelGroup orientation="horizontal">
          <ResizablePanel defaultSize="30">Files</ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel>Editor</ResizablePanel>
        </ResizablePanelGroup>
      </div>,
    );
    expect(screen.getByText("Files")).toBeInTheDocument();
    const handle = screen.getByRole("separator");
    expect(handle).toHaveAttribute("tabindex", "0");
    expect(handle.querySelectorAll("span span")).toHaveLength(3);
  });
});

function Slides({ loop = false }: { loop?: boolean }) {
  return (
    <Carousel label="Projects" loop={loop}>
      <CarouselContent>
        <CarouselItem>One</CarouselItem>
        <CarouselItem>Two</CarouselItem>
        <CarouselItem>Three</CarouselItem>
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
      <CarouselDots />
    </Carousel>
  );
}

describe("Carousel", () => {
  it("labels the carousel and its slides", async () => {
    render(<Slides />);
    expect(screen.getByRole("region", { name: "Projects" })).toHaveAttribute(
      "aria-roledescription",
      "carousel",
    );
    const slides = screen.getAllByRole("group");
    expect(slides).toHaveLength(3);
    await waitFor(() => expect(slides[1]).toHaveAccessibleName("2 of 3"));
    expect(slides[1]).toHaveAttribute("aria-roledescription", "slide");
  });

  it("starts on the first slide, with no way back unless it loops", async () => {
    const { unmount } = render(<Slides />);
    expect(await screen.findByRole("button", { name: "Go to slide 3" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go to slide 1" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("button", { name: "Previous slide" })).toBeDisabled();
    unmount();
    render(<Slides loop />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Previous slide" })).toBeEnabled(),
    );
  });

  it("scrolls to a slide from its dot and with the arrow keys", async () => {
    const user = userEvent.setup();
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    render(<Slides />);
    const items = document.querySelectorAll<HTMLElement>("[data-slot=carousel-item]");
    items.forEach((item, index) => {
      Object.defineProperty(item, "offsetLeft", { value: index * 300 });
    });
    await user.click(await screen.findByRole("button", { name: "Go to slide 3" }));
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 600 }));
    // Arrow keys work from anywhere inside the carousel, such as a dot.
    screen.getByRole("button", { name: "Go to slide 1" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 300 }));
  });
});
