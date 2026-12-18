import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  SettingsLayout,
  SettingsRow,
  SettingsSaveBar,
  SettingsSection,
} from "@/components/ui/settings-layout";
import { Switch } from "@/components/ui/switch";

const sections = [
  { id: "profile", label: "Profile" },
  { id: "alerts", label: "Alerts" },
];

/** jsdom has no layout, so every section would be at the top at once. */
const top = (name: string, value: number) => {
  screen.getByRole("region", { name }).getBoundingClientRect = () => ({ top: value }) as DOMRect;
};

const page = (
  <SettingsLayout sections={sections}>
    <SettingsSection id="profile" title="Your profile">
      <SettingsRow label="Show my status" description="To your team only.">
        <Switch />
      </SettingsRow>
    </SettingsSection>
    <SettingsSection id="alerts" title="Your alerts">
      Nothing yet
    </SettingsSection>
  </SettingsLayout>
);

describe("SettingsLayout", () => {
  it("links each row's label and description to its control", () => {
    render(page);
    expect(screen.getByRole("switch", { name: "Show my status" })).toHaveAccessibleDescription(
      "To your team only.",
    );
  });

  it("goes to a section and moves the focus there", async () => {
    render(page);
    top("Your alerts", 400);
    fireEvent.scroll(document);
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute(
      "aria-current",
      "location",
    );
    await userEvent.click(screen.getByRole("link", { name: "Alerts" }));
    expect(screen.getByRole("link", { name: "Alerts" })).toHaveAttribute(
      "aria-current",
      "location",
    );
    expect(screen.getByRole("region", { name: "Your alerts" })).toHaveFocus();
  });

  it("follows the scrolling", () => {
    render(page);
    top("Your profile", -400);
    top("Your alerts", 10);
    fireEvent.scroll(document);
    expect(screen.getByRole("link", { name: "Alerts" })).toHaveAttribute("aria-current");
    top("Your profile", 0);
    top("Your alerts", 410);
    fireEvent.scroll(document);
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current");
  });

  it("leaves the current section to you when you pass it", async () => {
    const onCurrentChange = vi.fn();
    render(
      <SettingsLayout sections={sections} current="profile" onCurrentChange={onCurrentChange}>
        Body
      </SettingsLayout>,
    );
    await userEvent.click(screen.getByRole("link", { name: "Alerts" }));
    expect(onCurrentChange).toHaveBeenCalledExactlyOnceWith("alerts");
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page");
  });
});

describe("SettingsSaveBar", () => {
  function App({ onSave }: { onSave: () => Promise<void> }) {
    const [dirty, setDirty] = React.useState(false);
    return (
      <>
        <button type="button" onClick={() => setDirty(true)}>
          Change
        </button>
        <SettingsSaveBar
          dirty={dirty}
          onSave={async () => {
            await onSave();
            setDirty(false);
          }}
          onReset={() => setDirty(false)}
        />
      </>
    );
  }
  const change = () => userEvent.click(screen.getByRole("button", { name: "Change" }));
  // Its name has "Loading" in it until the spinner has faded out.
  const save = async () => userEvent.click(await screen.findByRole("button", { name: "Save" }));

  it("shows up for changes, saves them, and goes", async () => {
    render(<App onSave={async () => {}} />);
    expect(screen.queryByText("You have unsaved changes")).toBeNull();
    await change();
    expect(screen.getByText("You have unsaved changes")).toBeInTheDocument();
    await save();
    expect(await screen.findByText("Saved")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Saved")).toBeNull(), { timeout: 4000 });
  });

  it("stays when saving fails", async () => {
    const onSave = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(null);
    render(<App onSave={onSave} />);
    await change();
    await save();
    expect(await screen.findByText("That didn't save. Try again.")).toBeInTheDocument();
    await save();
    expect(await screen.findByText("Saved")).toBeInTheDocument();
  });

  it("goes when the changes are undone", async () => {
    render(<App onSave={async () => {}} />);
    await change();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(screen.queryByText("You have unsaved changes")).toBeNull());
  });

  it("asks before leaving, but only with changes", async () => {
    render(<App onSave={async () => {}} />);
    const leave = () => {
      const event = new Event("beforeunload", { cancelable: true });
      act(() => void window.dispatchEvent(event));
      return event.defaultPrevented;
    };
    expect(leave()).toBe(false);
    await change();
    expect(leave()).toBe(true);
  });
});
