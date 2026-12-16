"use client";

import { Avatar, AvatarFallback } from "@eira/ui/components/avatar";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@eira/ui/components/hover-card";
import { CalendarDays, GitFork, Star } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const mention =
  "rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

export function HoverCardShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Profile"
        description="Rest the pointer on the name, or tab to it. The card rises from the link after a short pause, and stays open while you move onto it."
      >
        <p className="text-sm text-muted-foreground">
          Designed by{" "}
          <HoverCard>
            <HoverCardTrigger href="#hover-card" className={mention}>
              @ana
            </HoverCardTrigger>
            <HoverCardContent className="grid gap-3">
              <div className="flex items-center gap-3">
                <Avatar size="lg" status="online">
                  <AvatarFallback name="Ana Silva" />
                </Avatar>
                <div>
                  <p className="font-semibold">Ana Silva</p>
                  <p className="text-xs text-muted-foreground">@ana · Product designer</p>
                </div>
              </div>
              <p className="text-muted-foreground">
                Designs motion systems and the small details that make interfaces feel alive.
              </p>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" /> Joined February 2023
              </p>
            </HoverCardContent>
          </HoverCard>{" "}
          and built with care.
        </p>
      </Demo>
      <Demo
        title="Link preview"
        description="Opens on the side you choose, here above the link, and flips when there isn't room."
      >
        <p className="text-sm text-muted-foreground">
          The source lives in{" "}
          <HoverCard>
            <HoverCardTrigger href="#hover-card" className={mention}>
              eira-ui
            </HoverCardTrigger>
            <HoverCardContent side="top" className="grid w-80 gap-2">
              <p className="font-semibold">sbsmnt/eira-ui</p>
              <p className="text-muted-foreground">
                A motion-first React design system, installable with the shadcn CLI.
              </p>
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="size-2.5 rounded-full bg-sky-500" /> TypeScript
                </span>
                <span className="flex items-center gap-1">
                  <Star className="size-3.5" /> 1.2k
                </span>
                <span className="flex items-center gap-1">
                  <GitFork className="size-3.5" /> 84
                </span>
              </div>
            </HoverCardContent>
          </HoverCard>
          .
        </p>
      </Demo>
    </div>
  );
}
