import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "./avatar";
import { Badge, BadgeCount } from "./badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "./card";
import { Skeleton } from "./skeleton";

describe("Card", () => {
  it("renders its slots, and as a link when asChild", () => {
    render(
      <Card interactive asChild>
        <a href="/pro">
          <CardHeader>
            <CardTitle>Pro</CardTitle>
            <CardDescription>For growing teams</CardDescription>
            <CardAction>
              <Badge>Popular</Badge>
            </CardAction>
          </CardHeader>
          <CardContent>€24 a month</CardContent>
        </a>
      </Card>,
    );
    const link = screen.getByRole("link", { name: /Pro/ });
    expect(link).toHaveAttribute("data-slot", "card");
    expect(link).toHaveAttribute("data-interactive", "true");
    expect(screen.getByRole("heading", { name: "Pro" })).toBeInTheDocument();
    expect(screen.getByText("Popular").closest("[data-slot=card-action]")).toBeInTheDocument();
  });
});

describe("Badge", () => {
  it("shows a status dot, hidden from screen readers", () => {
    render(<Badge dot="pulse">Live</Badge>);
    const badge = screen.getByText("Live");
    expect(badge).toHaveTextContent("Live");
    expect(badge.querySelector("[aria-hidden=true]")).toBeInTheDocument();
  });

  it("caps counts, names them, and can hide zero", async () => {
    const { rerender } = render(<BadgeCount count={3} label="unread messages" hideZero />);
    expect(screen.getByRole("status", { name: "3 unread messages" })).toBeInTheDocument();

    rerender(<BadgeCount count={120} label="unread messages" hideZero />);
    expect(screen.getByRole("status", { name: "99+ unread messages" })).toBeInTheDocument();

    rerender(<BadgeCount count={0} label="unread messages" hideZero />);
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
  });
});

describe("Avatar", () => {
  it("shows initials named for screen readers while there's no image", () => {
    render(
      <Avatar>
        <AvatarImage src="/missing.png" alt="Ada Lovelace" />
        <AvatarFallback name="Ada Lovelace" />
      </Avatar>,
    );
    const fallback = screen.getByRole("img", { name: "Ada Lovelace" });
    expect(fallback).toHaveTextContent("AL");
    expect(fallback.style.getPropertyValue("--avatar-hue")).not.toBe("");
  });

  it("uses the default size outside a group", () => {
    render(
      <Avatar data-testid="avatar">
        <AvatarFallback name="Ada Lovelace" />
      </Avatar>,
    );
    expect(screen.getByTestId("avatar")).toHaveClass("size-10");
  });

  it("gives the same name the same colour", () => {
    render(
      <>
        <Avatar>
          <AvatarFallback name="Grace Hopper" data-testid="a" />
        </Avatar>
        <Avatar>
          <AvatarFallback name="Grace Hopper" data-testid="b" />
        </Avatar>
        <Avatar>
          <AvatarFallback name="Alan Turing" data-testid="c" />
        </Avatar>
      </>,
    );
    const hue = (id: string) => screen.getByTestId(id).style.getPropertyValue("--avatar-hue");
    expect(hue("a")).toBe(hue("b"));
    expect(hue("a")).not.toBe(hue("c"));
  });

  it("labels its status", () => {
    render(
      <Avatar status="online">
        <AvatarFallback name="Ada" />
      </Avatar>,
    );
    expect(screen.getByRole("img", { name: "online" })).toBeInTheDocument();
  });

  it("groups avatars and sums up the rest", () => {
    render(
      <AvatarGroup max={2} size="sm">
        {["Ada Lovelace", "Grace Hopper", "Alan Turing", "Katherine Johnson"].map((name) => (
          <Avatar key={name}>
            <AvatarFallback name={name} />
          </Avatar>
        ))}
      </AvatarGroup>,
    );
    expect(screen.getAllByRole("img", { name: /Lovelace|Hopper/ })).toHaveLength(2);
    expect(screen.queryByRole("img", { name: "Alan Turing" })).not.toBeInTheDocument();
    const more = screen.getByRole("img", { name: "2 more" });
    expect(more).toHaveClass("size-8");
  });
});

describe("Skeleton", () => {
  it("hides the placeholder from screen readers, then shows the content", () => {
    const { rerender } = render(
      <Skeleton loading className="h-4 w-40" data-testid="skeleton">
        Ada Lovelace
      </Skeleton>,
    );
    expect(screen.getByTestId("skeleton")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText("Ada Lovelace")).not.toBeInTheDocument();

    rerender(
      <Skeleton loading={false} className="h-4 w-40">
        Ada Lovelace
      </Skeleton>,
    );
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
  });
});
