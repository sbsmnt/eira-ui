"use client";

import {
  type VideoCaptions,
  type VideoChapter,
  VideoPlayer,
} from "@eira/ui/components/video-player";
import { Demo } from "~/app/_components/demo";

const chapters: VideoChapter[] = [
  { start: 0, title: "Dawn" },
  { start: 5, title: "Noon" },
  { start: 12, title: "Dusk" },
  { start: 17.5, title: "Night" },
];

const captions: VideoCaptions[] = [
  { src: "/media/a-day.en.vtt", lang: "en", label: "English", default: true },
  { src: "/media/a-day.pt.vtt", lang: "pt", label: "Português" },
];

export function VideoPlayerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Chapters and captions"
        description="Hover over the bar to look ahead. Click the picture, then try the keys: Space, the arrows, M, C and F."
        className="block"
      >
        <VideoPlayer
          src="/media/a-day.mp4"
          poster="/media/a-day.jpg"
          title="A day in the hills"
          chapters={chapters}
          captions={captions}
          preview
        />
      </Demo>
      <Demo title="Plain" description="Without chapters or captions, the bar is a single line.">
        <VideoPlayer
          src="/media/a-day.mp4"
          poster="/media/a-day.jpg"
          title="A day in the hills, plain"
          className="max-w-md"
        />
      </Demo>
    </div>
  );
}
