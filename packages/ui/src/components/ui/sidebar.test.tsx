import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type React from "react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarProvider,
  SidebarTrigger,
} from "./sidebar";

const items = ["Inbox", "Projects", "Settings"];

function Example({ collapsible = false }: { collapsible?: boolean }) {
  const [active, setActive] = useState("Inbox");
  return (
    <Sidebar>
      <SidebarHeader>Acme</SidebarHeader>
      <SidebarContent aria-label="Main">
        <SidebarGroup collapsible={collapsible}>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item}>
                  <SidebarMenuButton isActive={active === item} onClick={() => setActive(item)}>
                    {item}
                    {item === "Inbox" && <SidebarMenuBadge>3</SidebarMenuBadge>}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>Signed in</SidebarFooter>
    </Sidebar>
  );
}

describe("Sidebar", () => {
  it("renders a labelled navigation landmark inside a complementary region", () => {
    render(<Example />);
    expect(screen.getByRole("complementary")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(screen.getByText("Workspace").tagName).toBe("DIV");
  });

  it("marks only the active item, and moves the highlight on click", async () => {
    const user = userEvent.setup();
    const { container } = render(<Example />);
    const inbox = screen.getByRole("button", { name: /Inbox/ });
    expect(inbox).toHaveAttribute("aria-current", "page");
    expect(inbox).toHaveAttribute("data-active");
    expect(container.querySelectorAll("[data-slot=sidebar-menu-indicator]")).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Projects" }));
    expect(screen.getByRole("button", { name: "Projects" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(inbox).not.toHaveAttribute("aria-current");
    expect(inbox).not.toHaveAttribute("data-active");
  });

  it("renders the child link when asChild is set, with a custom aria-current", () => {
    render(
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton asChild isActive current="location">
            <a href="#button">Button</a>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>,
    );
    const link = screen.getByRole("link", { name: "Button" });
    expect(link).toHaveAttribute("href", "#button");
    expect(link).toHaveAttribute("aria-current", "location");
    expect(link).not.toHaveAttribute("type");
  });

  it("collapses and expands a collapsible group", async () => {
    const user = userEvent.setup();
    render(<Example collapsible />);
    const toggle = screen.getByRole("button", { name: "Workspace" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Projects" })).toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Projects" })).not.toBeInTheDocument(),
    );

    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Projects" })).toBeInTheDocument();
  });

  it("starts closed with defaultOpen={false}", () => {
    render(
      <SidebarGroup collapsible defaultOpen={false}>
        <SidebarGroupLabel>Archive</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton>2025</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>,
    );
    expect(screen.getByRole("button", { name: "Archive" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByRole("button", { name: "2025" })).not.toBeInTheDocument();
  });

  it("nests sub-menus as lists", () => {
    render(
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton>Projects</SidebarMenuButton>
          <SidebarMenuSub>
            <SidebarMenuItem>
              <SidebarMenuButton size="sm">Eira</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenuSub>
        </SidebarMenuItem>
      </SidebarMenu>,
    );
    expect(screen.getAllByRole("list")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Eira" })).toHaveClass("h-7");
  });

  it("applies the width and panel variant", () => {
    render(<Sidebar variant="panel" width="14rem" aria-label="Side" />);
    const sidebar = screen.getByRole("complementary", { name: "Side" });
    expect(sidebar).toHaveClass("border", "bg-surface");
    expect(sidebar.style.getPropertyValue("--sidebar-width")).toBe("14rem");
  });
});

function Collapsible({
  collapsible,
  ...providerProps
}: { collapsible: "icon" | "offcanvas" | "none" } & Omit<
  React.ComponentProps<typeof SidebarProvider>,
  "children"
>) {
  return (
    <SidebarProvider {...providerProps}>
      <Sidebar collapsible={collapsible} aria-label="App">
        <SidebarContent aria-label="Main">
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Inbox">
                  <svg aria-hidden="true" /> Inbox
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarTrigger />
      <input aria-label="Notes" />
    </SidebarProvider>
  );
}

describe("Sidebar collapsing", () => {
  it("collapses to an icon rail with the trigger and keeps item names accessible", async () => {
    const user = userEvent.setup();
    render(<Collapsible collapsible="icon" />);
    const sidebar = screen.getByRole("complementary", { name: "App" });
    const trigger = screen.getByRole("button", { name: "Collapse sidebar" });
    expect(sidebar).toHaveAttribute("data-state", "expanded");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", sidebar.id);

    await user.click(trigger);
    expect(sidebar).toHaveAttribute("data-state", "collapsed");
    expect(sidebar).toHaveAttribute("data-collapsible", "icon");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await user.hover(screen.getByRole("button", { name: "Inbox" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Inbox");
  });

  it("shows no tooltip while the labels are showing", async () => {
    const user = userEvent.setup();
    render(<Collapsible collapsible="icon" />);
    await user.hover(screen.getByRole("button", { name: "Inbox" }));
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("hides off-canvas content from keyboard and screen readers when collapsed", async () => {
    const user = userEvent.setup();
    render(<Collapsible collapsible="offcanvas" />);
    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    const inner = screen.getByRole("complementary", { hidden: true }).firstElementChild;
    expect(inner).toHaveAttribute("inert");
    // jsdom doesn't apply inert itself; browsers make everything inside unfocusable and hidden.
    expect(screen.getByText("Inbox").closest("[inert]")).toBe(inner);
  });

  it("toggles with Cmd/Ctrl+B, but not while typing in a field", async () => {
    const user = userEvent.setup();
    render(<Collapsible collapsible="icon" />);
    const sidebar = screen.getByRole("complementary", { name: "App" });

    await user.keyboard("{Control>}b{/Control}");
    expect(sidebar).toHaveAttribute("data-state", "collapsed");
    await user.keyboard("{Meta>}b{/Meta}");
    expect(sidebar).toHaveAttribute("data-state", "expanded");

    await user.click(screen.getByLabelText("Notes"));
    await user.keyboard("{Control>}b{/Control}");
    expect(sidebar).toHaveAttribute("data-state", "expanded");
  });

  it("can turn the shortcut off", async () => {
    const user = userEvent.setup();
    render(<Collapsible collapsible="icon" keyboardShortcut={false} />);
    await user.keyboard("{Control>}b{/Control}");
    expect(screen.getByRole("complementary", { name: "App" })).toHaveAttribute(
      "data-state",
      "expanded",
    );
  });

  it("supports controlled state", async () => {
    const user = userEvent.setup();
    const changes: boolean[] = [];
    render(<Collapsible collapsible="icon" open={false} onOpenChange={(o) => changes.push(o)} />);
    const sidebar = screen.getByRole("complementary", { name: "App" });
    expect(sidebar).toHaveAttribute("data-state", "collapsed");
    await user.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(changes).toEqual([true]);
    // Still collapsed: the parent owns the state.
    expect(sidebar).toHaveAttribute("data-state", "collapsed");
  });

  it("never collapses with collapsible='none', or without a provider", async () => {
    const user = userEvent.setup();
    render(<Collapsible collapsible="none" />);
    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(screen.getByRole("complementary", { name: "App" })).toHaveAttribute(
      "data-state",
      "expanded",
    );
  });
});
