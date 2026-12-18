"use client";

import { AudioPlayer } from "@eira/ui/components/audio-player";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const tracks = [
  {
    src: "/media/morning-kettle.mp3",
    title: "Morning Kettle",
    artist: "Small Hours",
    cover: "from-amber-200 via-orange-400 to-rose-500",
  },
  {
    src: "/media/last-tram.mp3",
    title: "Last Tram",
    artist: "Small Hours",
    cover: "from-sky-300 via-indigo-500 to-slate-900",
  },
];

function Playlist() {
  const [index, setIndex] = useState(0);
  const track = tracks[index] ?? tracks[0];
  const move = (by: number) => setIndex((index + by + tracks.length) % tracks.length);
  if (!track) return null;
  return (
    <AudioPlayer
      src={track.src}
      title={track.title}
      artist={track.artist}
      cover={<div className={`bg-linear-to-br ${track.cover}`} />}
      onPrevious={() => move(-1)}
      onNext={() => move(1)}
      onEnded={() => move(1)}
    />
  );
}

export function AudioPlayerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A playlist"
        description="Drag along the waveform to seek. The next track starts by itself if this one was playing."
        className="flex justify-center"
      >
        <Playlist />
      </Demo>
      <Demo
        title="Compact"
        description="One row, for a voice message. Starting it pauses the player above."
      >
        <AudioPlayer src="/media/last-tram.mp3" variant="compact" label="Voice message" />
      </Demo>
      <Demo
        title="Without a waveform"
        description="For long files, or ones whose site doesn't allow reading them."
      >
        <AudioPlayer
          src="/media/morning-kettle.mp3"
          variant="compact"
          label="Morning Kettle"
          waveform={false}
        />
      </Demo>
    </div>
  );
}
