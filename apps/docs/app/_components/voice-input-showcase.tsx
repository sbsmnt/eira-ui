"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@eira/ui/components/prompt-input";
import {
  VoiceInput,
  VoiceWaveform,
  type VoiceWaveformVariant,
} from "@eira/ui/components/voice-input";
import { useEffect, useState } from "react";
import { Demo } from "~/app/_components/demo";

/** Stands in for a speech service. Your recording stays in the browser, so it can't know the words. */
async function pretendToTranscribe(_audio: Blob, { duration }: { duration: number }) {
  await new Promise((done) => setTimeout(done, 1200));
  return `(Your words would appear here: ${duration.toFixed(1)} seconds recorded.)`;
}

function Composer() {
  const [text, setText] = useState("");
  return (
    <PromptInput
      value={text}
      onValueChange={setText}
      onSubmit={() => setText("")}
      className="w-full"
    >
      <PromptInputTextarea aria-label="Message" placeholder="Type, or press the microphone…" />
      <PromptInputToolbar>
        <VoiceInput
          transcribe={pretendToTranscribe}
          onTranscript={(words) => setText((current) => `${current} ${words}`.trim())}
        />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

function VoiceNote() {
  const [url, setUrl] = useState<string | null>(null);
  // Lets go of the recording when it's replaced.
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="flex h-12 items-center rounded-full border px-2">
        <VoiceInput
          maxDuration={30}
          waveform="ribbon"
          onRecord={(audio) => setUrl(URL.createObjectURL(audio))}
          labels={{ start: "Record a voice note" }}
        />
      </div>
      {url && (
        // biome-ignore lint/a11y/useMediaCaption: it's what the visitor just said
        <audio controls src={url} className="w-full" />
      )}
    </div>
  );
}

/** A made-up voice: short phrases with pauses between them. */
function pretendVoice() {
  const time = performance.now() / 1000;
  const phrase = Math.max(0, Math.sin(time * 1.6));
  return phrase * (0.35 + 0.65 * Math.abs(Math.sin(time * 11) * Math.cos(time * 7)));
}

const waveforms: { variant: VoiceWaveformVariant; name: string }[] = [
  { variant: "bars", name: "Bars" },
  { variant: "ribbon", name: "Ribbon" },
  { variant: "dots", name: "Dots" },
  { variant: "wave", name: "Wave" },
  { variant: "pulse", name: "Pulse" },
];

function Waveforms() {
  return (
    <div className="grid w-full gap-x-8 gap-y-6 sm:grid-cols-2">
      {waveforms.map(({ variant, name }) => (
        <div key={variant} className="grid gap-2">
          <p className="text-sm text-muted-foreground">{name}</p>
          <VoiceWaveform variant={variant} getLevel={pretendVoice} className="h-12 text-primary" />
        </div>
      ))}
    </div>
  );
}

export function VoiceInputShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="In a message box"
        description="Your browser will ask to use the microphone. Nothing leaves this page: the demo has no speech service, so it writes a stand-in for your words."
        className="block"
      >
        <Composer />
      </Demo>
      <Demo
        title="A voice note"
        description="Without a speech service, it just hands over the recording. This one stops by itself after 30 seconds."
      >
        <VoiceNote />
      </Demo>
      <Demo
        title="Waveforms"
        description="Set one with Voice Input's waveform prop, or use VoiceWaveform on its own. The first three show the last few seconds, and the other two only this moment. This voice is made up."
        className="block"
      >
        <Waveforms />
      </Demo>
    </div>
  );
}
