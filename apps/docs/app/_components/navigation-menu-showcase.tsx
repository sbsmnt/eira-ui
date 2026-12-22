"use client";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@eira/ui/components/navigation-menu";
import { BookOpen, Palette, Sparkles, Terminal } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const components = [
  ["#dialog", "Dialog", "A modal window that rises over a dimmed page."],
  ["#command", "Command", "A searchable list of actions, as a palette."],
  ["#table", "Table", "Rows that glide into place as they sort."],
  ["#carousel", "Carousel", "Slides you swipe, drag or step through."],
  ["#calendar", "Calendar", "Single dates and ranges, in any locale."],
  ["#toast", "Toast", "Brief messages that stack and swipe away."],
] as const;

const guides = [
  ["#install", Terminal, "Install", "Add the registry and your first components."],
  ["/themes", Palette, "Theming", "Tune the palette, radius and motion."],
  ["#animated-icons", Sparkles, "Motion", "How springs and tokens fit together."],
] as const;

export function NavigationMenuShowcase() {
  return (
    <Demo
      title="Site navigation"
      description="Hover or click a trigger: the frame grows to fit each panel, the new panel slides in from the side you moved towards, and the pill glides along the bar."
      className="block min-h-96"
    >
      <NavigationMenu className="mx-auto">
        <NavigationMenuList>
          <NavigationMenuItem value="start">
            <NavigationMenuTrigger>Getting started</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid gap-1 md:w-[30rem] md:grid-cols-[0.9fr_1fr]">
                <li className="row-span-3">
                  <NavigationMenuLink
                    href="#top"
                    className="h-full justify-end bg-linear-to-br from-primary/15 to-primary/5 p-5"
                  >
                    <BookOpen className="mb-2 size-6 text-primary" />
                    <span className="text-base font-semibold">Eira</span>
                    <span className="text-muted-foreground">
                      Motion-first components, installed with the shadcn CLI.
                    </span>
                  </NavigationMenuLink>
                </li>
                {guides.map(([href, Icon, title, text]) => (
                  <li key={title}>
                    <NavigationMenuLink href={href}>
                      <span className="flex items-center gap-2 font-medium">
                        <Icon /> {title}
                      </span>
                      <span className="text-muted-foreground">{text}</span>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem value="components">
            <NavigationMenuTrigger>Components</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid gap-1 md:w-[36rem] md:grid-cols-2">
                {components.map(([href, title, text]) => (
                  <li key={title}>
                    <NavigationMenuLink href={href}>
                      <span className="font-medium">{title}</span>
                      <span className="text-muted-foreground">{text}</span>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem value="icons">
            <NavigationMenuLink href="/animated-icons" className={navigationMenuTriggerStyle}>
              Icons
            </NavigationMenuLink>
          </NavigationMenuItem>
          <NavigationMenuIndicator />
        </NavigationMenuList>
      </NavigationMenu>
    </Demo>
  );
}
