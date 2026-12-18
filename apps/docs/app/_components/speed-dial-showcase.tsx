"use client";

import { SpeedDial, type SpeedDialAction } from "@eira/ui/components/speed-dial";
import { CalendarPlus, FileText, ImagePlus, Link2, Mail, Share2, Upload } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Notes() {
  const [last, setLast] = useState("");
  const actions: SpeedDialAction[] = [
    { label: "Note", icon: <FileText />, onSelect: () => setLast("note") },
    { label: "Event", icon: <CalendarPlus />, onSelect: () => setLast("event") },
    { label: "Photo", icon: <ImagePlus />, onSelect: () => setLast("photo") },
    { label: "Upload", icon: <Upload />, onSelect: () => setLast("upload") },
  ];
  return (
    <div className="relative h-96 rounded-xl border bg-background p-6">
      <p className="text-sm text-muted-foreground">
        {last ? `You picked: ${last}.` : "Press the button in the corner."}
      </p>
      <SpeedDial label="Create" actions={actions} className="absolute right-5 bottom-5" />
    </div>
  );
}

const share: SpeedDialAction[] = [
  { label: "Copy link", icon: <Link2 /> },
  { label: "Email", icon: <Mail />, href: "#email" },
  { label: "Export", icon: <FileText /> },
];

export function SpeedDialShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="In a line"
        description="Names next to the icons. In your app, use fixed instead of absolute."
        className="block"
      >
        <Notes />
      </Demo>
      <Demo
        title="In an arc"
        description="Takes less height, with the names on hover. It opens away from its corner."
        className="block"
      >
        <div className="relative h-64 rounded-xl border bg-background">
          <SpeedDial
            label="Share"
            shape="arc"
            corner="bottom-left"
            icon={<Share2 />}
            actions={share}
            className="absolute bottom-5 left-5"
          />
        </div>
      </Demo>
    </div>
  );
}
