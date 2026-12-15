"use client";

import { Button } from "@eira/ui/components/button";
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
} from "@eira/ui/components/sidebar";
import { spring } from "@eira/ui/lib/motion";
import {
  CalendarDays,
  ChevronsUpDown,
  FolderKanban,
  Inbox,
  type LucideIcon,
  Settings,
  Star,
  Sun,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

type Item = { id: string; label: string; icon?: LucideIcon; badge?: string };

const workspace: Item[] = [
  { id: "inbox", label: "Inbox", icon: Inbox, badge: "3" },
  { id: "today", label: "Today", icon: Sun },
  { id: "upcoming", label: "Upcoming", icon: CalendarDays },
];

const projects: Item[] = [
  { id: "eira", label: "Eira design system" },
  { id: "website", label: "Personal website" },
  { id: "garden", label: "Garden planner" },
];

const favourites: Item[] = [
  { id: "roadmap", label: "Roadmap", icon: Star },
  { id: "launch", label: "Launch checklist", icon: Star },
];

const allItems = [...workspace, ...projects, ...favourites, { id: "settings", label: "Settings" }];

type CollapseMode = "icon" | "offcanvas";

function AppShellDemo() {
  const [active, setActive] = useState("inbox");
  const [mode, setMode] = useState<CollapseMode>("icon");
  const current = allItems.find((item) => item.id === active);

  const button = (item: Item, size?: "sm") => (
    <SidebarMenuButton
      size={size}
      isActive={active === item.id}
      tooltip={item.label}
      onClick={() => setActive(item.id)}
    >
      {item.icon && <item.icon />}
      {item.label}
      {item.badge && <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>}
    </SidebarMenuButton>
  );

  return (
    // The docs menu owns Cmd/Ctrl+B on this page, so the demo leaves the shortcut off.
    <SidebarProvider keyboardShortcut={false}>
      <div className="flex h-[30rem] w-full overflow-hidden rounded-lg border bg-background">
        <Sidebar
          collapsible={mode}
          width="15rem"
          className="border-r bg-surface"
          aria-label="Demo app"
        >
          <SidebarHeader>
            <button
              type="button"
              className="flex w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-md p-1.5 text-left whitespace-nowrap transition-[background-color,padding] duration-(--duration-fast) hover:bg-accent group-data-[collapsible=icon]/sidebar:p-0.5"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
                A
              </span>
              <span className="grid leading-tight">
                <span className="text-sm font-semibold">Acme Studio</span>
                <span className="text-xs text-muted-foreground">Pro plan</span>
              </span>
              <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
            </button>
          </SidebarHeader>

          <SidebarContent aria-label="Demo app">
            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {workspace.map((item) => (
                    <SidebarMenuItem key={item.id}>{button(item)}</SidebarMenuItem>
                  ))}
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={active === "projects"}
                      tooltip="Projects"
                      onClick={() => setActive("projects")}
                    >
                      <FolderKanban /> Projects
                    </SidebarMenuButton>
                    <SidebarMenuSub>
                      {projects.map((item) => (
                        <SidebarMenuItem key={item.id}>{button(item, "sm")}</SidebarMenuItem>
                      ))}
                    </SidebarMenuSub>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup collapsible>
              <SidebarGroupLabel>Favourites</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {favourites.map((item) => (
                    <SidebarMenuItem key={item.id}>{button(item)}</SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={active === "settings"}
                  tooltip="Settings"
                  onClick={() => setActive("settings")}
                >
                  <Settings /> Settings
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>

        <div className="hidden min-w-0 flex-1 sm:block">
          <div className="flex h-12 items-center gap-2 border-b px-3">
            <SidebarTrigger />
            <div className="h-4 w-px bg-border" />
            <fieldset className="flex gap-1">
              <legend className="sr-only">Collapse style</legend>
              {(
                [
                  ["icon", "Icon rail"],
                  ["offcanvas", "Off-canvas"],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  size="sm"
                  variant={mode === value ? "secondary" : "ghost"}
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                  className="h-7 px-2.5 text-xs"
                >
                  {label}
                </Button>
              ))}
            </fieldset>
          </div>
          <div className="p-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={spring.smooth}
              >
                <h4 className="text-lg font-semibold">
                  {active === "projects" ? "Projects" : current?.label}
                </h4>
                <div className="mt-4 grid gap-2.5">
                  {[92, 76, 84, 60].map((width) => (
                    <div
                      key={width}
                      className="h-3 rounded-full bg-muted"
                      style={{ width: `${width}%` }}
                    />
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </SidebarProvider>
  );
}

export function SidebarShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Demo
        title="App shell"
        description="Click around: the highlight slides between items, Favourites collapses, and sub-items nest under Projects. Use the trigger to collapse the sidebar to an icon rail (hover an icon for its name) or slide it off-canvas."
      >
        <AppShellDemo />
      </Demo>
    </div>
  );
}
