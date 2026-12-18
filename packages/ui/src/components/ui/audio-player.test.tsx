import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AudioPlayer, getPeaks } from "@/components/ui/audio-player";

/** jsdom has no playback, so these do what a browser would. */
const media = HTMLMediaElement.prototype;
const state = new WeakMap<HTMLMediaElement, { paused: boolean; time: number; ended: boolean }>();
const of = (element: HTMLMediaElement) => {
  const found = state.get(element) ?? { paused: true, time: 0, ended: false };
  state.set(element, found);
  return found;
};
const tell = (element: Element, ...names: string[]) =>
  act(() => {
    for (const name of names) element.dispatchEvent(new Event(name));
  });

function fakePlayback(duration: number) {
  // Missing altogether in jsdom, so there would be nothing to spy on.
  Object.defineProperty(media, "error", { configurable: true, get: () => null });
  const define = (name: string, get: (this: HTMLMediaElement) => unknown) =>
    vi.spyOn(media, name as "currentTime", "get").mockImplementation(get as () => number);
  define("paused", function () {
    return of(this).paused;
  });
  define("ended", function () {
    return of(this).ended;
  });
  define("duration", () => duration);
  define("currentTime", function () {
    return of(this).time;
  });
  vi.spyOn(media, "currentTime", "set").mockImplementation(function (
    this: HTMLMediaElement,
    time: number,
  ) {
    of(this).time = time;
    this.dispatchEvent(new Event("timeupdate"));
  });
  vi.spyOn(media, "play").mockImplementation(async function (this: HTMLMediaElement) {
    of(this).paused = false;
    of(this).ended = false;
    this.dispatchEvent(new Event("play"));
  });
  vi.spyOn(media, "pause").mockImplementation(function (this: HTMLMediaElement) {
    of(this).paused = true;
    this.dispatchEvent(new Event("pause"));
  });
}

const sound = (root: ParentNode = document) =>
  root.querySelector("audio") as unknown as HTMLAudioElement;

describe("AudioPlayer", () => {
  beforeEach(() => fakePlayback(200));
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("plays and pauses", async () => {
    const user = userEvent.setup();
    render(<AudioPlayer src="/a.mp3" title="Kettle" artist="Small Hours" waveform={false} />);
    expect(screen.getByRole("group", { name: "Kettle" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(sound().paused).toBe(false);
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(sound().paused).toBe(true);
  });

  it("seeks with the keys on the waveform", async () => {
    const user = userEvent.setup();
    render(<AudioPlayer src="/a.mp3" title="Kettle" waveform={false} />);
    const bar = screen.getByRole("slider", { name: "Seek in Kettle" });
    act(() => bar.focus());
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(bar).toHaveAttribute("aria-valuetext", "0:10 of 3:20");
    await user.keyboard("{End}");
    expect(sound().currentTime).toBe(200);
    await user.keyboard("{ArrowRight}");
    expect(sound().currentTime).toBe(200);
    await user.keyboard("{Home}{ArrowLeft}");
    expect(sound().currentTime).toBe(0);
  });

  it("pauses the one that was playing when another starts", async () => {
    const user = userEvent.setup();
    render(
      <>
        <AudioPlayer src="/a.mp3" title="One" waveform={false} />
        <AudioPlayer src="/b.mp3" title="Two" waveform={false} />
      </>,
    );
    await user.click(screen.getAllByRole("button", { name: "Play" })[0] as HTMLElement);
    await user.click(screen.getByRole("button", { name: "Play" }));
    const [one, two] = [...document.querySelectorAll("audio")];
    expect(one?.paused).toBe(true);
    expect(two?.paused).toBe(false);
  });

  it("carries on with the next track only if it was playing", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AudioPlayer src="/a.mp3" waveform={false} />);
    rerender(<AudioPlayer src="/b.mp3" waveform={false} />);
    expect(media.play).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Play" }));
    // A browser stops when the address changes.
    of(sound()).paused = true;
    rerender(<AudioPlayer src="/c.mp3" waveform={false} />);
    expect(media.play).toHaveBeenCalledTimes(2);
  });

  it("goes round the speeds", async () => {
    const user = userEvent.setup();
    render(<AudioPlayer src="/a.mp3" waveform={false} />);
    await user.click(screen.getByRole("button", { name: "Speed: 1×" }));
    expect(sound().playbackRate).toBe(1.25);
    tell(sound(), "ratechange");
    expect(screen.getByRole("button", { name: "Speed: 1.25×" })).toBeVisible();
  });

  it("shows previous and next only when they do something", async () => {
    const user = userEvent.setup();
    const onNext = vi.fn();
    render(<AudioPlayer src="/a.mp3" waveform={false} onNext={onNext} />);
    expect(screen.queryByRole("button", { name: "Previous" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onNext).toHaveBeenCalledOnce();
  });

  it("says when it couldn't be played, and tries again", async () => {
    const user = userEvent.setup();
    const load = vi.spyOn(media, "load").mockImplementation(() => {});
    vi.spyOn(media, "error", "get").mockReturnValue({ code: 4 } as MediaError);
    render(<AudioPlayer src="/gone.mp3" waveform={false} />);
    expect(screen.getByRole("alert")).toHaveTextContent("This couldn't be played.");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(load).toHaveBeenCalledOnce();
  });

  it("uses the length given when the recording doesn't say", () => {
    vi.spyOn(media, "duration", "get").mockReturnValue(Number.POSITIVE_INFINITY);
    render(<AudioPlayer src="blob:x" variant="compact" duration={42} waveform={false} />);
    expect(screen.getByText("0:42")).toBeVisible();
  });

  it("works out the waveform, and copes when it can't", async () => {
    const fetch = vi.fn(async () => new Response("", { status: 404 }));
    vi.stubGlobal("fetch", fetch);
    const { rerender } = render(<AudioPlayer src="/missing.mp3" />);
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(screen.getByRole("slider", { name: "Seek in Audio" })).toBeVisible();
    rerender(<AudioPlayer src="/given.mp3" peaks={[0.5, 1]} />);
    expect(fetch).toHaveBeenCalledOnce();
    expect(document.querySelector('[style*="50%"]')).not.toBeNull();
  });
});

describe("getPeaks", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("measures how loud each part is, against the loudest", async () => {
    const samples = new Float32Array(1000).map((_, i) => (i < 500 ? 0.1 : i % 2 ? 0.4 : -0.4));
    vi.stubGlobal(
      "OfflineAudioContext",
      class {
        decodeAudioData = async () => ({ duration: 2, getChannelData: () => samples });
      },
    );
    const recording = { arrayBuffer: async () => new ArrayBuffer(8) } as Blob;
    expect(await getPeaks(recording, 4)).toEqual({ peaks: [0.25, 0.25, 1, 1], duration: 2 });
  });
});
