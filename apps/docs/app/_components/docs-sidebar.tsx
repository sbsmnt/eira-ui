"use client";

import { Button } from "@eira/ui/components/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@eira/ui/components/sheet";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@eira/ui/components/sidebar";
import { spring } from "@eira/ui/lib/motion";
import { cn } from "@eira/ui/lib/utils";
import { AppWindow, ChevronRight, Menu, Palette } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hrefFor, navGroups } from "~/app/_components/docs-nav";
import { usePagePath } from "~/app/_lib/use-page-path";

/** The sections of the home page that have their own entries. */
const homeSections = ["introduction", "install"];

/**
 * On the home page, the active section is the last one whose top has scrolled past the
 * sticky header.
 */
function useHomeSection(enabled: boolean) {
  const [active, setActive] = useState(homeSections[0]);

  useEffect(() => {
    if (!enabled) return;
    const update = () => {
      let current = homeSections[0];
      for (const id of homeSections) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 140) current = id;
      }
      setActive(current);
    };
    update();
    // Opening the page at #install jumps there without always firing a scroll event.
    const afterLoad = window.setTimeout(update, 150);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("hashchange", update);
    return () => {
      window.clearTimeout(afterLoad);
      window.removeEventListener("scroll", update);
      window.removeEventListener("hashchange", update);
    };
  }, [enabled]);

  return active;
}

/** The entry for the page you're on: a component page by its slug, or a home page section. */
function useActiveEntry() {
  const pathname = usePagePath();
  const home = useHomeSection(pathname === "/");
  if (pathname === "/") return home;
  if (pathname.startsWith("/components/")) return pathname.split("/")[2];
  if (pathname === "/ai") return "ai";
  if (pathname === "/faq") return "faq";
  if (pathname === "/animated-icons") return "icons";
  return undefined;
}

/** The docs' side menu, built with Eira's own Sidebar. It stays mounted between pages. */
export function DocsSidebar() {
  const active = useActiveEntry();
  const menu = useRef<HTMLElement>(null);

  // Keep the current page's entry in view, e.g. after arriving from search or a link.
  useEffect(() => {
    const link = menu.current?.querySelector<HTMLElement>(`[data-entry="${active}"]`);
    link?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <SidebarProvider>
      <Sidebar
        collapsible="icon"
        width="13rem"
        className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] py-6 lg:block"
        aria-label="Documentation"
      >
        <SidebarContent ref={menu} aria-label="Sections" className="px-0">
          {navGroups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={active === item.id}
                        current={item.id === "install" ? "location" : "page"}
                        tooltip={item.label}
                      >
                        <Link href={hrefFor(item.id)} data-entry={item.id}>
                          <item.icon /> {item.label}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
          <SidebarGroup>
            <SidebarGroupLabel>Tools</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Examples">
                    <Link href="/examples">
                      <AppWindow /> Examples
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Theme playground">
                    <Link href="/themes">
                      <Palette /> Theme playground
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="flex-row items-center gap-2 px-0 text-xs text-muted-foreground">
          <SidebarTrigger />
          <span className="whitespace-nowrap group-data-[collapsible=icon]/sidebar:hidden">
            Collapse · <kbd className="font-sans">⌘/Ctrl B</kbd>
          </span>
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  );
}

/**
 * Navigation for small screens, where the sidebar is hidden: a bar under the header that
 * names the page you're on and opens every entry in a side panel.
 */
export function DocsMobileNav() {
  const active = useActiveEntry();
  const [open, setOpen] = useState(false);
  const current = navGroups.flatMap((group) => group.items).find((item) => item.id === active);

  return (
    <div className="sticky top-14 z-10 -mx-6 mb-8 border-b bg-background/85 px-6 py-2 backdrop-blur lg:hidden">
      <Sheet side="left" open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="sm" className="-ml-2 gap-2">
            <Menu />
            <span className="text-muted-foreground">Docs</span>
            {current && (
              <>
                <ChevronRight className="size-3.5 text-muted-foreground" />
                <motion.span
                  key={current.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={spring.snappy}
                  className="truncate font-medium"
                >
                  {current.label}
                </motion.span>
              </>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent
          className="w-72 max-w-[85vw]"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const link = document.querySelector<HTMLElement>("[data-mobile-nav] [aria-current]");
            if (!link) return;
            // Centre the current entry in the panel's own scroll area. scrollIntoView would
            // scroll the page behind it too.
            let scroller = link.parentElement;
            while (scroller && scroller.scrollHeight <= scroller.clientHeight) {
              scroller = scroller.parentElement;
            }
            if (scroller && scroller !== document.documentElement && scroller !== document.body) {
              const offset =
                link.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
              scroller.scrollTop += offset - scroller.clientHeight / 2 + link.offsetHeight / 2;
            }
            link.focus({ preventScroll: true });
          }}
        >
          <SheetHeader>
            <SheetTitle>Docs</SheetTitle>
            <SheetDescription className="sr-only">Go to a component or guide.</SheetDescription>
          </SheetHeader>
          <SheetBody className="px-3 pb-6">
            <nav aria-label="Sections" data-mobile-nav className="grid gap-5">
              {navGroups.map((group) => (
                <div key={group.label} className="grid gap-1">
                  <p className="px-3 text-xs font-medium text-muted-foreground">{group.label}</p>
                  <ul className="grid">
                    {group.items.map((item) => {
                      const isActive = item.id === active;
                      return (
                        <li key={item.id}>
                          <Link
                            href={hrefFor(item.id)}
                            aria-current={isActive ? "page" : undefined}
                            onClick={() => setOpen(false)}
                            className={cn(
                              "relative isolate flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground outline-none",
                              "transition-colors duration-(--duration-fast) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                              "aria-[current]:font-medium aria-[current]:text-foreground [&_svg]:size-4",
                            )}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="mobile-nav-active"
                                transition={spring.snappy}
                                className="absolute inset-0 -z-10 rounded-md bg-accent"
                              />
                            )}
                            <item.icon /> {item.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              <div className="grid gap-1">
                <p className="px-3 text-xs font-medium text-muted-foreground">Tools</p>
                <Link
                  href="/examples"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-(--duration-fast) outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4"
                >
                  <AppWindow /> Examples
                </Link>
                <Link
                  href="/themes"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-(--duration-fast) outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4"
                >
                  <Palette /> Theme playground
                </Link>
              </div>
            </nav>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </div>
  );
}
