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
import { ChevronRight, Menu, Palette } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { navGroups } from "~/app/_components/docs-nav";

const sectionIds = navGroups.flatMap((group) => group.items.map((item) => item.id));

/**
 * The active section is the last one whose top has scrolled past the sticky header.
 * At the very bottom of the page the last section wins, since it may never reach the top.
 */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    // Five rect reads per scroll event is cheap, and unlike requestAnimationFrame it also
    // runs in background tabs. React skips the render when the section hasn't changed.
    const update = () => {
      let current = ids[0];
      for (const id of ids) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 140) current = id;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setActive(atBottom ? ids[ids.length - 1] : current);
    };

    update();
    // Opening the page at #section jumps there without always firing a scroll event.
    const afterLoad = window.setTimeout(update, 150);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("hashchange", update);
    return () => {
      window.clearTimeout(afterLoad);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("hashchange", update);
    };
  }, [ids]);

  return [active, setActive] as const;
}

/** The components page's side menu, built with Eira's own Sidebar. */
export function DocsSidebar() {
  const [active, setActive] = useActiveSection(sectionIds);

  // Arriving from another page (e.g. the header search) with #section: Next's client-side
  // navigation doesn't always scroll there, so do it once the page has laid out.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <SidebarProvider>
      <Sidebar
        collapsible="icon"
        width="13rem"
        className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] py-6 lg:block"
        aria-label="Documentation"
      >
        <SidebarContent aria-label="Sections" className="px-0">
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
                        current="location"
                        tooltip={item.label}
                        onClick={() => setActive(item.id)}
                      >
                        <a href={`#${item.id}`}>
                          <item.icon /> {item.label}
                        </a>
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
 * names the section you're in and opens every section in a side panel.
 */
export function DocsMobileNav() {
  const [active, setActive] = useActiveSection(sectionIds);
  const [open, setOpen] = useState(false);
  // The section picked in the panel, scrolled to once the panel has fully closed.
  const pending = useRef<string | null>(null);
  const current = navGroups.flatMap((group) => group.items).find((item) => item.id === active);

  const go = (id: string) => {
    pending.current = id;
    setActive(id);
    setOpen(false);
  };

  return (
    <div className="sticky top-14 z-10 -mx-6 mb-8 border-b bg-background/85 px-6 py-2 backdrop-blur lg:hidden">
      <Sheet side="left" open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="sm" className="-ml-2 gap-2">
            <Menu />
            <span className="text-muted-foreground">Components</span>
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
          // Runs once the panel has slid away and released the page's scroll: jump to the
          // section picked, and keep focus from going back to the menu button.
          onCloseAutoFocus={(event) => {
            const id = pending.current;
            if (!id) return;
            event.preventDefault();
            pending.current = null;
            document.getElementById(id)?.scrollIntoView({ block: "start" });
            history.replaceState(null, "", `#${id}`);
          }}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const link = document.querySelector<HTMLElement>("[data-mobile-nav] [aria-current]");
            if (!link) return;
            // Centre the current section in the panel's own scroll area. scrollIntoView would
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
            <SheetTitle>Components</SheetTitle>
            <SheetDescription className="sr-only">Jump to a section of this page.</SheetDescription>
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
                          <a
                            href={`#${item.id}`}
                            aria-current={isActive ? "location" : undefined}
                            onClick={(event) => {
                              event.preventDefault();
                              go(item.id);
                            }}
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
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              <div className="grid gap-1">
                <p className="px-3 text-xs font-medium text-muted-foreground">Tools</p>
                <Link
                  href="/themes"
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
