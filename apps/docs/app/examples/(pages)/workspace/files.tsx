"use client";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@eira/ui/components/empty";
import { FileUpload, FileUploadDropzone, formatBytes } from "@eira/ui/components/file-upload";
import { toast } from "@eira/ui/components/toast";
import { type TreeNode, TreeView } from "@eira/ui/components/tree-view";
import { FileText, Folder, FolderOpen, Image, Moon } from "lucide-react";
import { useState } from "react";

const folder: [React.ReactNode, React.ReactNode] = [<Folder key="c" />, <FolderOpen key="o" />];

const start: TreeNode[] = [
  {
    id: "poster",
    label: "Poster",
    icon: folder,
    children: [
      { id: "poster-1.png", label: "poster-1.png", icon: <Image />, meta: "1.1 MB" },
      { id: "poster-2.png", label: "poster-2.png", icon: <Image />, meta: "1.3 MB" },
      { id: "poster-3.png", label: "poster-3.png", icon: <Image />, meta: "1.2 MB" },
    ],
  },
  {
    id: "notes",
    label: "Notes",
    icon: folder,
    children: [{ id: "films.txt", label: "films.txt", icon: <FileText />, meta: "1 KB" }],
  },
];

/** The moon grows from one version to the next, as promised in the comments. */
const moons: Record<string, string> = {
  "poster-1.png": "size-12",
  "poster-2.png": "size-20",
  "poster-3.png": "size-36",
};

function Poster({ moon }: { moon: string }) {
  return (
    <div
      role="img"
      aria-label="The poster: a moon over dark blue water, with the words Film nights"
      className="relative flex aspect-3/4 w-full max-w-72 flex-col justify-between overflow-hidden rounded-lg bg-linear-to-b from-slate-950 via-indigo-950 to-blue-700 p-6 text-white shadow-xl"
    >
      <div className={`self-end rounded-full bg-amber-100 ${moon}`} />
      <div className="text-4xl leading-none font-semibold tracking-tight">
        Film
        <br />
        nights
        <p className="mt-3 text-sm font-normal tracking-normal text-white/80">
          Six films by the harbour
        </p>
      </div>
    </div>
  );
}

function Preview({ id }: { id: string | null }) {
  const moon = id ? moons[id] : undefined;
  if (moon) return <Poster moon={moon} />;
  if (id === "films.txt")
    return (
      <div className="w-full max-w-prose rounded-lg border bg-surface p-6 text-sm leading-relaxed">
        <p>Mon: something funny</p>
        <p>Tue: something old</p>
        <p>Wed: one for the children, early</p>
        <p>Thu: the long one</p>
        <p>Fri: music</p>
        <p>Sat: whatever wins the vote</p>
      </div>
    );
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Moon />
        </EmptyMedia>
        <EmptyTitle>{id ? "No preview" : "Pick a file"}</EmptyTitle>
        <EmptyDescription>
          {id ? "Files you add stay in your browser and aren't opened." : "It opens here."}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function Files() {
  const [tree, setTree] = useState(start);
  const [open, setOpen] = useState(["poster", "notes", "added"]);
  const [selected, setSelected] = useState<string | null>("poster-3.png");

  const add = (files: File[]) => {
    if (files.length === 0) return;
    setTree((nodes) => {
      const before = nodes.find(({ id }) => id === "added")?.children ?? [];
      const fresh = files.map((file, at) => ({
        id: `added-${before.length + at}`,
        label: file.name,
        icon: <FileText />,
        meta: formatBytes(file.size),
      }));
      return [
        ...nodes.filter(({ id }) => id !== "added"),
        { id: "added", label: "Added by you", icon: folder, children: [...before, ...fresh] },
      ];
    });
    toast.success(files.length === 1 ? `Added ${files[0]?.name}` : `Added ${files.length} files`);
  };

  return (
    <div className="grid gap-6 md:grid-cols-[20rem_minmax(0,1fr)]">
      <div className="grid content-start gap-4">
        <div className="rounded-xl border bg-surface p-2">
          <TreeView
            label="Files"
            items={tree}
            expanded={open}
            onExpandedChange={setOpen}
            selected={selected}
            onSelectedChange={(id, node) => !node.children && setSelected(id)}
          />
        </div>
        {/* Each file goes straight into the tree, so there's never a list waiting here. */}
        <FileUpload value={[]} onValueChange={add} multiple maxFiles={10}>
          <FileUploadDropzone className="py-6" />
        </FileUpload>
      </div>
      <div className="grid min-h-96 place-items-center rounded-xl bg-muted/50 p-6">
        <Preview id={selected} />
      </div>
    </div>
  );
}
