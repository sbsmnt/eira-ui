"use client";

import { type TreeNode, TreeView } from "@eira/ui/components/tree-view";
import { File, FileCode, FileJson, FileText, Folder, FolderOpen, Image } from "lucide-react";
import { useMemo, useState } from "react";
import { Demo } from "~/app/_components/demo";

const folder: [React.ReactNode, React.ReactNode] = [<Folder key="c" />, <FolderOpen key="o" />];

const project: TreeNode[] = [
  {
    id: "app",
    label: "app",
    icon: folder,
    children: [
      {
        id: "app/dashboard",
        label: "dashboard",
        icon: folder,
        children: [
          { id: "app/dashboard/page.tsx", label: "page.tsx", icon: <FileCode />, meta: "4 KB" },
          { id: "app/dashboard/chart.tsx", label: "chart.tsx", icon: <FileCode />, meta: "7 KB" },
        ],
      },
      { id: "app/layout.tsx", label: "layout.tsx", icon: <FileCode />, meta: "2 KB" },
      { id: "app/page.tsx", label: "page.tsx", icon: <FileCode />, meta: "3 KB" },
    ],
  },
  {
    id: "public",
    label: "public",
    icon: folder,
    children: [
      { id: "public/logo.svg", label: "logo.svg", icon: <Image />, meta: "1 KB" },
      { id: "public/cover.png", label: "cover.png", icon: <Image />, meta: "184 KB" },
    ],
  },
  { id: "package.json", label: "package.json", icon: <FileJson />, meta: "1 KB" },
  { id: "README.md", label: "README.md", icon: <FileText />, meta: "5 KB" },
  { id: ".env.local", label: ".env.local", icon: <File />, meta: "Locked", disabled: true },
];

function Explorer() {
  const [selected, setSelected] = useState("app/dashboard/chart.tsx");
  return (
    <div className="grid w-full gap-4 sm:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="rounded-lg border bg-background p-1.5">
        <TreeView
          label="Project files"
          items={project}
          defaultExpanded={["app", "app/dashboard"]}
          selected={selected}
          onSelectedChange={setSelected}
        />
      </div>
      <div className="grid content-start gap-1 rounded-lg border border-dashed p-4 text-sm">
        <p className="text-muted-foreground">Open file</p>
        <p className="font-mono break-all">{selected}</p>
        <p className="mt-3 text-xs text-muted-foreground">
          Try the keyboard: arrows to move, Right and Left to open and close, a letter to jump, and
          * to open every folder at that level.
        </p>
      </div>
    </div>
  );
}

const permissions: TreeNode[] = [
  {
    id: "projects",
    label: "Projects",
    children: [
      { id: "projects.view", label: "View projects" },
      { id: "projects.edit", label: "Edit projects" },
      { id: "projects.delete", label: "Delete projects" },
    ],
  },
  {
    id: "billing",
    label: "Billing",
    children: [
      { id: "billing.invoices", label: "See invoices" },
      {
        id: "billing.payment",
        label: "Payment methods",
        children: [
          { id: "billing.payment.view", label: "View cards" },
          { id: "billing.payment.edit", label: "Add and remove cards" },
        ],
      },
    ],
  },
  {
    id: "members",
    label: "Members",
    children: [
      { id: "members.invite", label: "Invite people" },
      { id: "members.remove", label: "Remove people" },
      { id: "members.owner", label: "Transfer ownership", disabled: true },
    ],
  },
];

function Permissions() {
  const [checked, setChecked] = useState(["projects.view", "projects.edit", "billing.invoices"]);
  const total = useMemo(() => {
    const count = (nodes: TreeNode[]): number =>
      nodes.reduce(
        (sum, node) => sum + (node.children ? count(node.children) : node.disabled ? 0 : 1),
        0,
      );
    return count(permissions);
  }, []);
  return (
    <div className="grid w-full gap-3">
      <TreeView
        label="Permissions"
        items={permissions}
        checkable
        guides={false}
        defaultExpanded={["projects", "billing"]}
        checked={checked}
        onCheckedChange={setChecked}
      />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {checked.length} of {total} permissions granted.
      </p>
    </div>
  );
}

export function TreeViewShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="A file explorer"
        description="Folders fold open to their height and swap to an open icon; the selection bar slides to the file you pick. Sizes sit at the end of each row."
        wide
        className="block"
      >
        <Explorer />
      </Demo>
      <Demo
        title="With checkboxes"
        description="checkable adds a box to every item. Checking a group checks everything in it; a group with only some checked shows a dash."
        className="block"
      >
        <Permissions />
      </Demo>
      <Demo
        title="Minimal"
        description="No icons and no guide lines: just labels, for an outline or a table of contents."
        className="block"
      >
        <TreeView
          label="Guide outline"
          guides={false}
          defaultExpanded={["start"]}
          items={[
            {
              id: "start",
              label: "Getting started",
              children: [
                { id: "install", label: "Installation" },
                { id: "theme", label: "Theming" },
              ],
            },
            {
              id: "components",
              label: "Components",
              children: [
                { id: "forms", label: "Forms" },
                { id: "overlays", label: "Overlays" },
              ],
            },
            { id: "faq", label: "FAQ" },
          ]}
        />
      </Demo>
    </div>
  );
}
