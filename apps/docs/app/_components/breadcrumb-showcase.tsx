"use client";

import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@eira/ui/components/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@eira/ui/components/dropdown-menu";
import { Folder, House } from "lucide-react";
import { Fragment, useState } from "react";
import { Demo } from "~/app/_components/demo";

function PathDemo() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#breadcrumb" className="inline-flex items-center gap-1.5">
            <House className="size-3.5" /> Home
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <BreadcrumbEllipsis label="Show hidden pages" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Components</DropdownMenuItem>
              <DropdownMenuItem>Navigation</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#breadcrumb">Breadcrumb</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Examples</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

const tree: Record<string, string[]> = {
  Projects: ["Eira", "Portfolio"],
  Eira: ["Components", "Themes"],
  Portfolio: ["Case studies", "Photos"],
  Components: ["Menus", "Navigation"],
  Themes: ["Presets"],
  "Case studies": ["Checkout redesign"],
};

function FolderDemo() {
  const [path, setPath] = useState(["Projects"]);
  const current = path[path.length - 1] ?? "Projects";
  const children = tree[current] ?? [];

  return (
    <div className="grid w-full gap-4">
      <Breadcrumb>
        <BreadcrumbList>
          {path.map((name, index) => (
            <Fragment key={path.slice(0, index + 1).join("/")}>
              {index > 0 && <BreadcrumbSeparator>/</BreadcrumbSeparator>}
              <BreadcrumbItem>
                {index === path.length - 1 ? (
                  <BreadcrumbPage>{name}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <button type="button" onClick={() => setPath(path.slice(0, index + 1))}>
                      {name}
                    </button>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="flex min-h-10 flex-wrap gap-2">
        {children.length === 0 ? (
          <p className="text-sm text-muted-foreground">This folder is empty.</p>
        ) : (
          children.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setPath([...path, name])}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border bg-surface px-3 py-2 text-sm shadow-xs hover:bg-accent"
            >
              <Folder className="size-4 text-muted-foreground" /> {name}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

export function BreadcrumbShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Path"
        description="Links underline from the left on hover, and the last item is the current page. The ellipsis opens a menu of the pages it hides."
      >
        <PathDemo />
      </Demo>
      <Demo
        title="Going deeper"
        description="Open a folder and its name slides into the trail; pick an earlier item to go back. This one uses a slash as the separator."
      >
        <FolderDemo />
      </Demo>
    </div>
  );
}
