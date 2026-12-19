import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, buttonVariants } from "./button";

describe("Button", () => {
  it("renders a native button with type=button by default", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveAttribute("type", "button");
  });

  it("applies variant and size classes and merges className", () => {
    render(
      <Button variant="outline" size="lg" className="px-10">
        Go
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button).toHaveClass("border", "h-12", "px-10");
    expect(button).not.toHaveClass("px-6");
  });

  it("calls onClick when clicked", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click</Button>);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not call onClick while disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Click
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  describe("loading", () => {
    it("marks the button busy and announces the loading label", () => {
      render(
        <Button loading loadingLabel="Saving">
          Save
        </Button>,
      );
      const button = screen.getByRole("button");
      expect(button).toHaveAttribute("aria-busy", "true");
      expect(button).toHaveTextContent("Saving");
    });

    it("stays focusable but ignores clicks and keyboard activation", async () => {
      const onClick = vi.fn();
      const user = userEvent.setup();
      render(
        <Button loading onClick={onClick}>
          Save
        </Button>,
      );
      const button = screen.getByRole("button");
      expect(button).toBeEnabled();

      button.focus();
      expect(button).toHaveFocus();
      await user.keyboard("{Enter}");
      // jsdom ignores pointer-events, so this exercises the onClick guard.
      await user.click(button);
      expect(onClick).not.toHaveBeenCalled();
    });

    it("keeps the label in the layout so the width does not change", () => {
      render(<Button loading>Save changes</Button>);
      const label = screen.getByText("Save changes");
      expect(label).toBeInTheDocument();
      expect(label).toHaveClass("opacity-0");
    });
  });

  it("renders its child with button styles when asChild is set", () => {
    render(
      <Button asChild variant="secondary">
        <a href="/docs">Docs</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Docs" });
    expect(link).toHaveAttribute("href", "/docs");
    expect(link).toHaveClass(...buttonVariants({ variant: "secondary" }).split(" "));
  });

  it("gives links no height or padding of their own, at any size", () => {
    for (const size of ["sm", "md", "lg"] as const) {
      const { unmount } = render(
        <Button variant="link" size={size}>
          Read more
        </Button>,
      );
      const link = screen.getByRole("button");
      expect(link).toHaveClass("h-auto", "px-0");
      expect(link.className).not.toMatch(/(^| )(h-\d+|px-[1-9])/);
      unmount();
    }
  });

  it("forwards refs to the underlying element", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>Ref</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });
});
