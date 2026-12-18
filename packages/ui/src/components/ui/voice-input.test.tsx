import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VoiceInput, VoiceWaveform, type VoiceWaveformVariant } from "@/components/ui/voice-input";

const track = { stop: vi.fn() };
const stream = { getTracks: () => [track] } as unknown as MediaStream;
const getUserMedia = vi.fn<() => Promise<MediaStream>>();
let level = 0.5;

class FakeRecorder {
  state = "inactive";
  mimeType = "audio/webm";
  ondataavailable?: (event: { data: Blob }) => void;
  onstop?: () => void;
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    queueMicrotask(() => {
      this.ondataavailable?.({ data: new Blob(["sound"]) });
      this.onstop?.();
    });
  }
}

class FakeAudio {
  state = "running";
  createAnalyser() {
    return {
      fftSize: 0,
      getFloatTimeDomainData: (samples: Float32Array) => samples.fill(level),
    };
  }
  createMediaStreamSource() {
    return { connect() {} };
  }
  async resume() {}
  async close() {
    this.state = "closed";
  }
}

beforeEach(() => {
  level = 0.5;
  track.stop.mockClear();
  getUserMedia.mockReset().mockResolvedValue(stream);
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.stubGlobal("AudioContext", FakeAudio);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const begin = async () => {
  await press("Record your voice");
  await screen.findByRole("button", { name: "Finish recording" });
};

describe("VoiceInput", () => {
  it("records and hands over the sound, then lets go of the microphone", async () => {
    const onRecord = vi.fn();
    const onStatusChange = vi.fn();
    render(<VoiceInput onRecord={onRecord} onStatusChange={onStatusChange} />);
    await begin();
    expect(screen.getByRole("button", { name: "Finish recording" })).toHaveFocus();
    expect(screen.getByText("Recording")).toBeInTheDocument();
    await press("Finish recording");
    await waitFor(() => expect(onRecord).toHaveBeenCalledTimes(1));
    expect(onRecord.mock.calls[0]?.[0]).toBeInstanceOf(Blob);
    expect(onRecord.mock.calls[0]?.[1].duration).toBeGreaterThan(0);
    expect(track.stop).toHaveBeenCalled();
    expect(await screen.findByRole("button", { name: "Record your voice" })).toHaveFocus();
    expect(onStatusChange.mock.calls.flat()).toEqual(["starting", "recording", "idle"]);
  });

  it("throws the recording away on Escape", async () => {
    const onRecord = vi.fn();
    render(<VoiceInput onRecord={onRecord} />);
    await begin();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Record your voice" })).toBeInTheDocument();
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(onRecord).not.toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalled();
  });

  it("gives the words, and keeps the recording when that fails", async () => {
    const onTranscript = vi.fn();
    const onRecord = vi.fn();
    const transcribe = vi
      .fn<(audio: Blob) => Promise<string>>()
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValue("hello there");
    render(<VoiceInput transcribe={transcribe} onTranscript={onTranscript} onRecord={onRecord} />);
    await begin();
    await press("Finish recording");
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't write that down.");
    await press("Try again");
    await waitFor(() => expect(onTranscript).toHaveBeenCalledWith("hello there"));
    expect(transcribe.mock.calls[1]?.[0]).toBe(transcribe.mock.calls[0]?.[0]);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(onRecord).toHaveBeenCalledTimes(1);
  });

  it("aborts the words when it's cancelled", async () => {
    const onTranscript = vi.fn();
    let signal: AbortSignal | undefined;
    let answer: (text: string) => void = () => {};
    render(
      <VoiceInput
        onTranscript={onTranscript}
        transcribe={(_audio, details) => {
          signal = details.signal;
          return new Promise((done) => {
            answer = done;
          });
        }}
      />,
    );
    await begin();
    await press("Finish recording");
    await screen.findAllByText("Writing it down…");
    await press("Cancel recording");
    expect(signal?.aborted).toBe(true);
    await act(async () => answer("too late"));
    expect(onTranscript).not.toHaveBeenCalled();
  });

  it.each([
    ["NotAllowedError", "The microphone is blocked in your browser's settings."],
    ["NotFoundError", "No microphone found."],
    ["AbortError", "Couldn't start recording."],
  ])("explains a %s", async (name, message) => {
    getUserMedia.mockRejectedValueOnce(new DOMException("no", name));
    render(<VoiceInput />);
    await press("Record your voice");
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    await press("Dismiss");
    expect(screen.getByRole("button", { name: "Record your voice" })).toBeInTheDocument();
  });

  it("says when the browser can't record", async () => {
    vi.stubGlobal("MediaRecorder", undefined);
    render(<VoiceInput />);
    await press("Record your voice");
    expect(screen.getByRole("alert")).toHaveTextContent("This browser can't record sound.");
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
  });

  it("lets go of a microphone that's allowed too late", async () => {
    let allow: (stream: MediaStream) => void = () => {};
    getUserMedia.mockReturnValueOnce(
      new Promise((done) => {
        allow = done;
      }),
    );
    const { unmount } = render(<VoiceInput />);
    await press("Record your voice");
    unmount();
    await act(async () => allow(stream));
    expect(track.stop).toHaveBeenCalled();
  });

  it("finishes by itself at the longest length", async () => {
    const onRecord = vi.fn();
    render(<VoiceInput onRecord={onRecord} maxDuration={0.3} />);
    await begin();
    await waitFor(() => expect(onRecord).toHaveBeenCalled());
  });

  it("tells you when it can't hear anything", async () => {
    level = 0;
    render(<VoiceInput />);
    await begin();
    expect(await screen.findAllByText("Can't hear anything", {}, { timeout: 4500 })).toHaveLength(
      2,
    );
  }, 8000);
});

describe("VoiceWaveform", () => {
  it.each<VoiceWaveformVariant>(["bars", "ribbon", "dots", "wave", "pulse"])(
    "draws %s from the level, with only real numbers",
    async (variant) => {
      const drawn: number[] = [];
      let shapes = 0;
      const context = new Proxy({} as Record<string, unknown>, {
        get: (target, key: string) =>
          target[key] ??
          ((...args: unknown[]) => {
            for (const arg of args) if (typeof arg === "number") drawn.push(arg);
            if (key === "fill" || key === "stroke") shapes++;
            return { addColorStop() {} };
          }),
      });
      vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
      vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(200);
      vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(40);
      const getLevel = vi.fn(() => 0.6);
      const { unmount } = render(<VoiceWaveform variant={variant} getLevel={getLevel} />);
      await waitFor(() => expect(getLevel.mock.calls.length).toBeGreaterThan(2));
      unmount();
      expect(shapes).toBeGreaterThan(0);
      expect(drawn.every(Number.isFinite)).toBe(true);
    },
  );

  it("draws the recording in the style asked for", async () => {
    render(<VoiceInput waveform="wave" />);
    await begin();
    expect(document.querySelector("[data-slot=voice-waveform]")).toHaveAttribute(
      "data-variant",
      "wave",
    );
  });
});
