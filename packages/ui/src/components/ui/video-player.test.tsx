import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VideoPlayer } from "@/components/ui/video-player";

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

const film = () => document.querySelector("video") as HTMLVideoElement;
const chapters = [
  { start: 0, title: "Dawn" },
  { start: 30, title: "Noon" },
];

async function start(props: Partial<React.ComponentProps<typeof VideoPlayer>> = {}) {
  const user = userEvent.setup();
  render(<VideoPlayer src="/a.mp4" title="A day" {...props} />);
  await user.click(screen.getByRole("button", { name: "Play A day" }));
  return user;
}

describe("VideoPlayer", () => {
  beforeEach(() => fakePlayback(100));
  afterEach(() => vi.restoreAllMocks());

  it("starts from the big button, which hands over to the controls", async () => {
    render(<VideoPlayer src="/a.mp4" title="A day" />);
    expect(screen.queryByRole("slider", { name: "Seek" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Play A day" }));
    expect(film().paused).toBe(false);
    expect(screen.getByRole("slider", { name: "Seek" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "A day" })).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Play A day" })).toBeNull());
  });

  it("answers to the keys", async () => {
    const user = await start();
    await user.keyboard("l");
    expect(film().currentTime).toBe(10);
    await user.keyboard("{ArrowLeft}");
    expect(film().currentTime).toBe(5);
    await user.keyboard("5");
    expect(film().currentTime).toBe(50);
    await user.keyboard(" ");
    expect(film().paused).toBe(true);
    await user.keyboard("k");
    expect(film().paused).toBe(false);
    await user.keyboard("m");
    expect(film().muted).toBe(true);
  });

  it("doesn't skip twice when the bar has the focus", async () => {
    const user = await start();
    act(() => screen.getByRole("slider", { name: "Seek" }).focus());
    await user.keyboard("{ArrowRight}");
    expect(film().currentTime).toBe(5);
  });

  it("lets Space press the button that has the focus", async () => {
    const user = await start();
    act(() => screen.getByRole("button", { name: "Mute" }).focus());
    await user.keyboard(" ");
    expect(film().muted).toBe(true);
    expect(film().paused).toBe(false);
  });

  it("names the chapter that's playing", async () => {
    const user = await start({ chapters });
    expect(screen.getByText("Dawn")).toBeInTheDocument();
    await user.keyboard("4");
    expect(screen.getByText("Noon")).toBeInTheDocument();
  });

  it("changes the speed from the menu", async () => {
    const user = await start();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("menuitemradio", { name: "1.5×" }));
    expect(film().playbackRate).toBe(1.5);
  });

  it("draws the captions, and turns them off", async () => {
    const track = Object.assign(new EventTarget(), {
      mode: "disabled",
      activeCues: [{ text: "Then it all turns <i>orange</i>.\nAll of it." }],
    });
    const before = Object.getOwnPropertyDescriptor(media, "textTracks");
    Object.defineProperty(media, "textTracks", { configurable: true, get: () => [track] });
    const user = await start({
      captions: [{ src: "/en.vtt", lang: "en", label: "English", default: true }],
    });
    expect(track.mode).toBe("hidden");
    expect(screen.getByText("Then it all turns orange.")).toBeInTheDocument();
    expect(screen.getByText("All of it.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Captions" }));
    expect(track.mode).toBe("disabled");
    expect(screen.queryByText("All of it.")).toBeNull();
    if (before) Object.defineProperty(media, "textTracks", before);
    else Reflect.deleteProperty(media, "textTracks");
  });

  it("skips when a side is tapped twice, and doesn't pause on a tap", async () => {
    await start();
    film().getBoundingClientRect = () => ({ left: 0, width: 300 }) as DOMRect;
    const tap = () => {
      const event = new MouseEvent("click", { bubbles: true, clientX: 290 });
      fireEvent(film(), Object.assign(event, { pointerType: "touch" }));
    };
    tap();
    expect(film().paused).toBe(false);
    expect(film().currentTime).toBe(0);
    tap();
    expect(film().currentTime).toBe(10);
  });

  it("says when it couldn't be played, and tries again", async () => {
    const load = vi.spyOn(media, "load").mockImplementation(() => {});
    vi.spyOn(media, "error", "get").mockReturnValue({ code: 4 } as MediaError);
    render(<VideoPlayer src="/gone.mp4" title="A day" />);
    expect(screen.getByRole("alert")).toHaveTextContent("This video couldn't be played.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(load).toHaveBeenCalledOnce();
  });

  it("shows it's loading while it waits", async () => {
    await start();
    tell(film(), "waiting");
    expect(screen.getByRole("status")).toBeInTheDocument();
    tell(film(), "playing");
    expect(screen.queryByRole("status")).toBeNull();
  });
});
