import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConsentGate, CookieConsent, useCookieConsent } from "@/components/ui/cookie-consent";

// A key for each test, since an answer is also kept for as long as the page lasts.
let count = 0;
let key = "";
beforeEach(() => {
  localStorage.clear();
  key = `test-${count++}`;
});
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const box = () => screen.queryByRole("region", { name: "Can we use cookies?" });
const store = (version: string, at: number) =>
  localStorage.setItem(key, JSON.stringify({ version, at, choices: { necessary: true } }));

function Settings() {
  const { allows, openSettings } = useCookieConsent(key);
  return (
    <button type="button" onClick={openSettings}>
      Statistics {allows("analytics") ? "on" : "off"}
    </button>
  );
}

describe("CookieConsent", () => {
  it("sends nothing from the server", () => {
    expect(renderToString(<CookieConsent storageKey={key} />)).toBe("");
  });

  it("allows nothing optional until it's answered", async () => {
    const onAnswer = vi.fn();
    render(
      <>
        <Settings />
        <CookieConsent storageKey={key} onAnswer={onAnswer} />
      </>,
    );
    expect(box()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Statistics off" })).toBeInTheDocument();
    await press("Only necessary");
    expect(onAnswer).toHaveBeenCalledWith({
      necessary: true,
      preferences: false,
      analytics: false,
      marketing: false,
    });
    await waitFor(() => expect(box()).not.toBeInTheDocument());
  });

  it("saves chosen ones, all off to begin with", async () => {
    render(
      <>
        <Settings />
        <CookieConsent storageKey={key} />
      </>,
    );
    await press("Let me choose");
    const switches = screen.getAllByRole("switch");
    expect(switches).toHaveLength(3);
    for (const item of switches) expect(item).not.toBeChecked();
    await userEvent.click(screen.getByRole("switch", { name: "Statistics" }));
    await press("Save my choices");
    expect(screen.getByRole("button", { name: "Statistics on" })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(key) ?? "").choices.analytics).toBe(true);
  });

  it("stays away once answered, until it's opened again", async () => {
    store("1", Date.now());
    render(
      <>
        <Settings />
        <CookieConsent storageKey={key} />
      </>,
    );
    expect(box()).not.toBeInTheDocument();
    await press("Statistics off");
    await waitFor(() => expect(box()).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(box()).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Statistics off" })).toHaveFocus();
  });

  it("doesn't take Escape for an answer", async () => {
    render(<CookieConsent storageKey={key} />);
    await press("Let me choose");
    await userEvent.keyboard("{Escape}");
    expect(box()).toBeInTheDocument();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("asks again for a new version, or after long enough", () => {
    store("1", Date.now());
    const { unmount } = render(<CookieConsent storageKey={key} version="2" />);
    expect(box()).toBeInTheDocument();
    unmount();
    act(() => store("1", Date.now() - 200 * 24 * 60 * 60 * 1000));
    render(<CookieConsent storageKey={key} />);
    expect(box()).toBeInTheDocument();
  });

  it("survives something odd in storage", () => {
    localStorage.setItem(key, "{oops");
    render(<CookieConsent storageKey={key} />);
    expect(box()).toBeInTheDocument();
  });
});

describe("ConsentGate", () => {
  it("shows what's inside once allowed, and leaves the question open", async () => {
    render(
      <>
        <CookieConsent storageKey={key} />
        <ConsentGate storageKey={key} category="marketing">
          The film
        </ConsentGate>
      </>,
    );
    expect(screen.queryByText("The film")).not.toBeInTheDocument();
    await press("Allow and show");
    expect(screen.getByText("The film")).toBeInTheDocument();
    expect(box()).toBeInTheDocument();
  });
});
