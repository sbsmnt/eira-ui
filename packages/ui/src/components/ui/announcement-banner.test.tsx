import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnnouncementBanner, BannerCountdown } from "@/components/ui/announcement-banner";

const gone = (text: string) => waitFor(() => expect(screen.queryByText(text)).toBeNull());

describe("AnnouncementBanner", () => {
  beforeEach(() => localStorage.clear());

  it("closes, then tells you", async () => {
    const onDismiss = vi.fn();
    render(<AnnouncementBanner onDismiss={onDismiss}>News</AnnouncementBanner>);
    expect(screen.getByRole("region", { name: "Announcement" })).toHaveTextContent("News");
    await userEvent.click(screen.getByRole("button", { name: "Close announcement" }));
    await gone("News");
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("remembers it was closed, until the key changes", async () => {
    const first = render(<AnnouncementBanner storageKey="one">News</AnnouncementBanner>);
    await userEvent.click(await screen.findByRole("button", { name: "Close announcement" }));
    await gone("News");
    first.unmount();
    const { rerender } = render(<AnnouncementBanner storageKey="one">News</AnnouncementBanner>);
    expect(screen.queryByText("News")).toBeNull();
    rerender(<AnnouncementBanner storageKey="two">News</AnnouncementBanner>);
    expect(await screen.findByText("News")).toBeInTheDocument();
  });

  it("still shows when storage is switched off", async () => {
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    render(<AnnouncementBanner storageKey="one">News</AnnouncementBanner>);
    expect(await screen.findByText("News")).toBeInTheDocument();
    get.mockRestore();
  });

  it("can't be closed when you say so", () => {
    render(<AnnouncementBanner dismissible={false}>News</AnnouncementBanner>);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("takes turns by itself", async () => {
    render(<AnnouncementBanner messages={["One", "Two"]} interval={0.05} />);
    expect(screen.getByText("One")).toBeInTheDocument();
    expect(await screen.findByText("Two")).toBeInTheDocument();
  });

  it("waits while the focus is on it", async () => {
    render(<AnnouncementBanner messages={["One", "Two"]} interval={0.05} />);
    act(() => screen.getByRole("button", { name: "Close announcement" }).focus());
    await new Promise((done) => setTimeout(done, 200));
    expect(screen.queryByText("Two")).toBeNull();
  });

  it("goes round both ways with the arrows", async () => {
    render(<AnnouncementBanner messages={["One", "Two", "Three"]} interval={999} />);
    await userEvent.click(screen.getByRole("button", { name: "Previous announcement" }));
    expect(screen.getByText("Three")).toBeInTheDocument();
    await gone("One");
    await userEvent.click(screen.getByRole("button", { name: "Next announcement" }));
    expect(screen.getByText("One")).toBeInTheDocument();
  });
});

describe("BannerCountdown", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows days only when there are some", async () => {
    vi.spyOn(Date, "now").mockReturnValue(0);
    const { rerender } = render(
      <BannerCountdown to={(2 * 86_400 + 3 * 3600 + 4 * 60 + 5) * 1000} />,
    );
    // The dashes from before the first tick fade out first.
    await waitFor(() => expect(screen.getByRole("timer")).toHaveTextContent("2d03h04m05s"));
    rerender(<BannerCountdown to={65_000} />);
    await waitFor(() => expect(screen.getByRole("timer")).toHaveTextContent("00h01m05s"));
  });

  it("says so once when the time is up", async () => {
    const onEnd = vi.fn();
    render(
      <BannerCountdown to={Date.now() + 150} onEnd={onEnd}>
        It's over
      </BannerCountdown>,
    );
    expect(await screen.findByText("It's over")).toBeInTheDocument();
    expect(onEnd).toHaveBeenCalledOnce();
  });
});
