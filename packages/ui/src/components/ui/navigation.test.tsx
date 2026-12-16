import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./breadcrumb";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  paginationRange,
} from "./pagination";
import { Separator } from "./separator";
import { Toggle, ToggleGroup, ToggleGroupItem } from "./toggle";

describe("Separator", () => {
  it("is skipped by screen readers unless it separates real sections", () => {
    render(
      <>
        <Separator data-testid="decorative" />
        <Separator decorative={false} orientation="vertical" />
        <Separator>or</Separator>
      </>,
    );
    expect(screen.getByTestId("decorative")).toHaveAttribute("role", "none");
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
    expect(screen.getByText("or")).toBeInTheDocument();
  });
});

describe("Toggle", () => {
  it("stays pressed after a click", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(
      <Toggle aria-label="Bold" onPressedChange={onPressedChange}>
        B
      </Toggle>,
    );
    const bold = screen.getByRole("button", { name: "Bold" });
    expect(bold).toHaveAttribute("aria-pressed", "false");
    await user.click(bold);
    expect(bold).toHaveAttribute("aria-pressed", "true");
    expect(onPressedChange).toHaveBeenCalledWith(true);
  });
});

describe("ToggleGroup", () => {
  it("keeps one choice in a single group and moves with the arrow keys", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <ToggleGroup
        type="single"
        defaultValue="left"
        onValueChange={onValueChange}
        aria-label="Align"
      >
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
        <ToggleGroupItem value="center">Center</ToggleGroupItem>
        <ToggleGroupItem value="right">Right</ToggleGroupItem>
      </ToggleGroup>,
    );
    const [left, center, right] = screen.getAllByRole("radio");
    expect(left).toHaveAttribute("aria-checked", "true");
    await user.click(right as HTMLElement);
    expect(right).toHaveAttribute("aria-checked", "true");
    expect(left).toHaveAttribute("aria-checked", "false");
    expect(onValueChange).toHaveBeenLastCalledWith("right");
    await user.keyboard("{ArrowLeft}");
    expect(center).toHaveFocus();
    await user.keyboard(" ");
    expect(center).toHaveAttribute("aria-checked", "true");
  });

  it("toggles items on their own in a multiple group", async () => {
    const user = userEvent.setup();
    function Formatting() {
      const [value, setValue] = React.useState(["bold"]);
      return (
        <>
          <ToggleGroup type="multiple" value={value} onValueChange={setValue} variant="outline">
            <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
            <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
          </ToggleGroup>
          <output>{value.join(",")}</output>
        </>
      );
    }
    render(<Formatting />);
    await user.click(screen.getByRole("button", { name: "Italic" }));
    expect(screen.getByRole("status")).toHaveTextContent("bold,italic");
    await user.click(screen.getByRole("button", { name: "Bold" }));
    expect(screen.getByRole("status")).toHaveTextContent("italic");
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "false");
  });
});

describe("Breadcrumb", () => {
  it("lists links and marks the current page", () => {
    render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbEllipsis />
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Settings</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav.querySelectorAll("li[aria-hidden=true]")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByText("Settings")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("More pages")).toHaveClass("sr-only");
  });
});

describe("paginationRange", () => {
  it("shows every page when they fit", () => {
    expect(paginationRange({ page: 3, pageCount: 7 })).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(paginationRange({ page: 1, pageCount: 0 })).toEqual([]);
  });

  it("collapses gaps into ellipses and keeps the same length", () => {
    expect(paginationRange({ page: 1, pageCount: 20 })).toEqual([
      1,
      2,
      3,
      4,
      5,
      "ellipsis-end",
      20,
    ]);
    expect(paginationRange({ page: 10, pageCount: 20 })).toEqual([
      1,
      "ellipsis-start",
      9,
      10,
      11,
      "ellipsis-end",
      20,
    ]);
    expect(paginationRange({ page: 20, pageCount: 20 })).toEqual([
      1,
      "ellipsis-start",
      16,
      17,
      18,
      19,
      20,
    ]);
    expect(paginationRange({ page: 4, pageCount: 20 })).toEqual([
      1,
      2,
      3,
      4,
      5,
      "ellipsis-end",
      20,
    ]);
    expect(paginationRange({ page: 10, pageCount: 40, siblings: 2, boundaries: 2 })).toHaveLength(
      11,
    );
  });
});

describe("Pagination", () => {
  it("marks the current page and steps with previous and next", async () => {
    const user = userEvent.setup();
    function Pages() {
      const [page, setPage] = React.useState(1);
      const pageCount = 10;
      return (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious disabled={page === 1} onClick={() => setPage(page - 1)} />
            </PaginationItem>
            {paginationRange({ page, pageCount }).map((item) =>
              typeof item === "number" ? (
                <PaginationItem key={item}>
                  <PaginationLink isActive={item === page} onClick={() => setPage(item)}>
                    {item}
                  </PaginationLink>
                </PaginationItem>
              ) : (
                <PaginationItem key={item}>
                  <PaginationEllipsis />
                </PaginationItem>
              ),
            )}
            <PaginationItem>
              <PaginationNext disabled={page === pageCount} onClick={() => setPage(page + 1)} />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      );
    }
    render(<Pages />);
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
    const previous = screen.getByRole("button", { name: "Go to the previous page" });
    expect(previous).toBeDisabled();
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Go to the next page" }));
    expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "1" })).not.toHaveAttribute("aria-current");
    await user.click(screen.getByRole("button", { name: "10" }));
    expect(screen.getByRole("button", { name: "Go to the next page" })).toBeDisabled();
    expect(screen.getAllByText("More pages")).toHaveLength(1);
  });

  it("renders links when given an href, and disables them without one", () => {
    render(
      <>
        <PaginationLink href="?page=2">2</PaginationLink>
        <PaginationNext href="?page=3" disabled />
      </>,
    );
    expect(screen.getByRole("link", { name: "2" })).toHaveAttribute("href", "?page=2");
    const next = screen.getByLabelText("Go to the next page");
    expect(next).not.toHaveAttribute("href");
    expect(next).toHaveAttribute("aria-disabled", "true");
  });
});
