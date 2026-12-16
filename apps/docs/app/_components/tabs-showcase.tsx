"use client";

import { Badge } from "@eira/ui/components/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@eira/ui/components/tabs";
import { Columns3, LayoutGrid, List } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const activity = [
  { who: "Ada", what: "merged “Motion tokens”", when: "2h ago" },
  { who: "Grace", what: "opened “Drawer snap points”", when: "5h ago" },
  { who: "Alan", what: "commented on “Tabs”", when: "Yesterday" },
];

function ProjectTabs() {
  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList aria-label="Project">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">
          Activity
          <Badge size="sm" variant="soft">
            3
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
        <TabsTrigger value="billing" disabled>
          Billing
        </TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="text-sm">
        <p className="font-medium">Eira design system</p>
        <p className="mt-1 text-muted-foreground">
          Motion-first React components on Radix, Tailwind and Motion. 27 components, 5 in review.
        </p>
      </TabsContent>
      <TabsContent value="activity">
        <ul className="grid gap-2 text-sm">
          {activity.map((item) => (
            <li key={item.what} className="flex justify-between gap-4">
              <span>
                <span className="font-medium">{item.who}</span> {item.what}
              </span>
              <span className="shrink-0 text-muted-foreground">{item.when}</span>
            </li>
          ))}
        </ul>
      </TabsContent>
      <TabsContent value="settings" className="text-sm text-muted-foreground">
        Visibility, members and integrations live here.
      </TabsContent>
    </Tabs>
  );
}

const views = [
  { value: "list", label: "List", icon: List },
  { value: "grid", label: "Grid", icon: LayoutGrid },
  { value: "board", label: "Board", icon: Columns3 },
];

const board = [
  { name: "To do", cards: ["a", "b", "c"] },
  { name: "Doing", cards: ["d"] },
  { name: "Done", cards: ["e", "f"] },
];

function ViewTabs() {
  return (
    <Tabs defaultValue="grid" className="w-full">
      <TabsList variant="pills" aria-label="View">
        {views.map(({ value, label, icon: Icon }) => (
          <TabsTrigger key={value} value={value}>
            <Icon /> {label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="list" className="grid gap-1.5">
        {[0, 1, 2].map((row) => (
          <div key={row} className="h-6 rounded-md bg-muted" />
        ))}
      </TabsContent>
      <TabsContent value="grid" className="grid grid-cols-3 gap-1.5">
        {[0, 1, 2, 3, 4, 5].map((cell) => (
          <div key={cell} className="h-10 rounded-md bg-muted" />
        ))}
      </TabsContent>
      <TabsContent value="board" className="grid grid-cols-3 gap-1.5">
        {board.map((column) => (
          <div
            key={column.name}
            className="grid content-start gap-1.5 rounded-md border border-dashed p-1.5"
          >
            {column.cards.map((card) => (
              <div key={card} className="h-5 rounded bg-muted" />
            ))}
          </div>
        ))}
      </TabsContent>
    </Tabs>
  );
}

export function TabsShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Underline"
        description="The indicator slides to the chosen tab, and the panel eases in from that side. Arrow keys move between tabs; disabled ones are skipped."
      >
        <ProjectTabs />
      </Demo>
      <Demo
        title="Pills"
        description="A segmented control for switching how the same content is shown. The highlight slides behind the labels."
      >
        <ViewTabs />
      </Demo>
    </div>
  );
}
