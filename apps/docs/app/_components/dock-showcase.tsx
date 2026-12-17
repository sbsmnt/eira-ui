"use client";

import { Dock, DockItem } from "@eira/ui/components/dock";
import {
  Calendar,
  Camera,
  FileText,
  Folder,
  Mail,
  MessageCircle,
  Music,
  Settings,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const apps = [
  { label: "Files", icon: Folder },
  { label: "Mail", icon: Mail },
  { label: "Messages", icon: MessageCircle },
  { label: "Calendar", icon: Calendar },
  { label: "Notes", icon: FileText },
  { label: "Photos", icon: Camera },
  { label: "Music", icon: Music },
  { label: "Settings", icon: Settings },
];

function Desktop() {
  const [open, setOpen] = useState<string[]>(["Files", "Mail"]);
  return (
    <div className="grid w-full gap-3">
      <div className="flex min-h-48 items-end justify-center rounded-xl bg-[linear-gradient(135deg,var(--color-sky-400),var(--color-violet-500),var(--color-pink-400))] px-4 pt-20 pb-4">
        <Dock label="Apps">
          {apps.map(({ label, icon: Icon }) => (
            <DockItem
              key={label}
              label={label}
              active={open.includes(label)}
              onClick={() =>
                setOpen((list) =>
                  list.includes(label) ? list.filter((item) => item !== label) : [...list, label],
                )
              }
            >
              <Icon />
            </DockItem>
          ))}
          <span aria-hidden="true" className="mx-1 h-8 w-px self-center bg-border" />
          <DockItem label="Bin" disabled>
            <Trash2 />
          </DockItem>
        </Dock>
      </div>
      <p className="text-sm text-muted-foreground">
        Open: {open.length ? open.join(", ") : "nothing"}. Click an app to open or close it.
      </p>
    </div>
  );
}

export function DockShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        wide
        title="An app dock"
        description="Sweep the pointer along it: the icon underneath swells most, its neighbours a little, on a spring. Tab in and use the arrow keys for the same ripple. A dot marks open apps; the bin is disabled."
      >
        <Desktop />
      </Demo>
      <Demo
        title="Vertical and smaller"
        description="orientation='vertical' stacks it, with labels to the side. size and magnification set the resting and largest sizes."
        // Room for the items to swell, so the card never changes height.
        className="h-80 items-center justify-center"
      >
        <Dock label="Tools" orientation="vertical" size={36} magnification={52} distance={100}>
          {apps.slice(0, 5).map(({ label, icon: Icon }) => (
            <DockItem key={label} label={label}>
              <Icon />
            </DockItem>
          ))}
        </Dock>
      </Demo>
      <Demo
        title="Links"
        description="With href, an item is a link; active marks the current page."
        className="justify-center"
      >
        <Dock label="Sections" size={40} magnification={60}>
          <DockItem label="Mail" href="#dock" active>
            <Mail />
          </DockItem>
          <DockItem label="Calendar" href="#dock">
            <Calendar />
          </DockItem>
          <DockItem label="Notes" href="#dock">
            <FileText />
          </DockItem>
        </Dock>
      </Demo>
    </div>
  );
}
