"use client";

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
import { cn } from "@eira/ui/lib/utils";
import {
  AppWindow,
  BellRing,
  Bold,
  BookOpen,
  BookOpenText,
  Calendar,
  CalendarDays,
  ChevronsDownUp,
  ChevronsRight,
  ChevronsUpDown,
  CircleDot,
  CircleUser,
  ClipboardCheck,
  Columns3,
  Command,
  CreditCard,
  Download,
  FolderKanban,
  GalleryHorizontal,
  Gauge,
  Hash,
  IdCard,
  Inbox,
  Keyboard,
  LetterText,
  ListChecks,
  Loader,
  LoaderCircle,
  type LucideIcon,
  MessageSquare,
  MessageSquareText,
  MousePointerClick,
  OctagonAlert,
  Palette,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PanelTop,
  Ratio as RatioIcon,
  RectangleEllipsis,
  RectangleHorizontal,
  Rows3,
  ScrollText,
  SeparatorHorizontal,
  Shapes,
  SlidersHorizontal,
  SquareCheck,
  SquareMenu,
  SquareMousePointer,
  SquareSplitHorizontal,
  SquareStack,
  Table2,
  Tag,
  Tags,
  TextCursorInput,
  TextSearch,
  ToggleRight,
  TriangleAlert,
  Type,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type SectionLink = { id: string; label: string; icon: LucideIcon };

const groups: { label: string; items: SectionLink[] }[] = [
  {
    label: "Getting started",
    items: [
      { id: "introduction", label: "Introduction", icon: BookOpen },
      { id: "install", label: "Install", icon: Download },
    ],
  },
  {
    label: "Components",
    items: [
      { id: "button", label: "Button", icon: MousePointerClick },
      { id: "button-group", label: "Button group", icon: SquareSplitHorizontal },
      { id: "input", label: "Input & Field", icon: TextCursorInput },
      { id: "input-group", label: "Input group", icon: RectangleHorizontal },
      { id: "label", label: "Label", icon: Type },
      { id: "textarea", label: "Textarea", icon: LetterText },
      { id: "number-input", label: "Number input", icon: Hash },
      { id: "otp-input", label: "OTP input", icon: RectangleEllipsis },
      { id: "tag-input", label: "Tag input", icon: Tags },
      { id: "file-upload", label: "File upload", icon: Upload },
      { id: "select", label: "Select", icon: ChevronsUpDown },
      { id: "combobox", label: "Combobox", icon: TextSearch },
      { id: "date-picker", label: "Date picker", icon: CalendarDays },
      { id: "calendar", label: "Calendar", icon: Calendar },
      { id: "checkbox", label: "Checkbox", icon: SquareCheck },
      { id: "radio-group", label: "Radio group", icon: CircleDot },
      { id: "switch", label: "Switch", icon: ToggleRight },
      { id: "toggle", label: "Toggle", icon: Bold },
      { id: "slider", label: "Slider", icon: SlidersHorizontal },
      { id: "form", label: "Form", icon: ClipboardCheck },
      { id: "popover", label: "Popover", icon: MessageSquare },
      { id: "tooltip", label: "Tooltip", icon: MessageSquareText },
      { id: "hover-card", label: "Hover card", icon: IdCard },
      { id: "dropdown-menu", label: "Dropdown menu", icon: SquareMenu },
      { id: "context-menu", label: "Context menu", icon: SquareMousePointer },
      { id: "menubar", label: "Menubar", icon: AppWindow },
      { id: "command", label: "Command", icon: Command },
      { id: "dialog", label: "Dialog", icon: SquareStack },
      { id: "alert-dialog", label: "Alert dialog", icon: OctagonAlert },
      { id: "drawer", label: "Drawer", icon: PanelBottom },
      { id: "sheet", label: "Sheet", icon: PanelRight },
      { id: "toast", label: "Toast", icon: BellRing },
      { id: "alert", label: "Alert", icon: TriangleAlert },
      { id: "card", label: "Card", icon: CreditCard },
      { id: "empty", label: "Empty", icon: Inbox },
      { id: "badge", label: "Badge", icon: Tag },
      { id: "kbd", label: "Kbd", icon: Keyboard },
      { id: "separator", label: "Separator", icon: SeparatorHorizontal },
      { id: "aspect-ratio", label: "Aspect ratio", icon: RatioIcon },
      { id: "avatar", label: "Avatar", icon: CircleUser },
      { id: "skeleton", label: "Skeleton", icon: LoaderCircle },
      { id: "spinner", label: "Spinner", icon: Loader },
      { id: "progress", label: "Progress", icon: Gauge },
      { id: "tabs", label: "Tabs", icon: FolderKanban },
      { id: "navigation-menu", label: "Navigation menu", icon: PanelTop },
      { id: "breadcrumb", label: "Breadcrumb", icon: ChevronsRight },
      { id: "pagination", label: "Pagination", icon: BookOpenText },
      { id: "accordion", label: "Accordion", icon: ChevronsDownUp },
      { id: "collapsible", label: "Collapsible", icon: ChevronsUpDown },
      { id: "item", label: "Item", icon: Rows3 },
      { id: "list", label: "List", icon: ListChecks },
      { id: "table", label: "Table", icon: Table2 },
      { id: "scroll-area", label: "Scroll area", icon: ScrollText },
      { id: "resizable", label: "Resizable", icon: Columns3 },
      { id: "carousel", label: "Carousel", icon: GalleryHorizontal },
      { id: "sidebar", label: "Sidebar", icon: PanelLeft },
      { id: "icons", label: "Animated icons", icon: Shapes },
    ],
  },
];

const sectionIds = groups.flatMap((group) => group.items.map((item) => item.id));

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
        if (top !== undefined && top <= 120) current = id;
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

  return (
    <SidebarProvider>
      <Sidebar
        collapsible="icon"
        width="13rem"
        className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] py-6 lg:block"
        aria-label="Documentation"
      >
        <SidebarContent aria-label="Sections" className="px-0">
          {groups.map((group) => (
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

/** Section links for small screens, where the sidebar is hidden. */
export function DocsMobileNav() {
  return (
    <nav aria-label="Sections" className="-mx-6 mb-10 overflow-x-auto px-6 lg:hidden">
      <ul className="flex w-max gap-2">
        {groups
          .flatMap((group) => group.items)
          .map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border bg-surface px-3 py-1.5 text-sm text-muted-foreground",
                  "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground",
                  "[&_svg]:size-3.5",
                )}
              >
                <item.icon /> {item.label}
              </a>
            </li>
          ))}
      </ul>
    </nav>
  );
}
