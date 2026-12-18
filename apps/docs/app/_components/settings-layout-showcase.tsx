"use client";

import { Button } from "@eira/ui/components/button";
import { Input } from "@eira/ui/components/input";
import {
  SettingsLayout,
  SettingsRow,
  SettingsSaveBar,
  SettingsSection,
} from "@eira/ui/components/settings-layout";
import { Switch } from "@eira/ui/components/switch";
import { Textarea } from "@eira/ui/components/textarea";
import { Bell, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const start = {
  name: "Robin Vale",
  bio: "",
  status: true,
  mentions: true,
  digest: false,
  sounds: true,
  twoStep: false,
};

/** Stands in for your server. */
const wait = () => new Promise((done) => setTimeout(done, 900));

function Account() {
  const [saved, setSaved] = useState(start);
  const [draft, setDraft] = useState(start);
  const change = (part: Partial<typeof start>) => setDraft({ ...draft, ...part });
  return (
    <section
      aria-label="Account settings"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keyboard has to reach it
      tabIndex={0}
      className="h-120 overflow-y-auto rounded-xl border bg-background p-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <SettingsLayout
        className="[--settings-top:0px]"
        sections={[
          { id: "profile", label: "Profile", icon: <UserRound /> },
          { id: "alerts", label: "Alerts", icon: <Bell /> },
          { id: "security", label: "Security", icon: <ShieldCheck /> },
        ]}
      >
        <SettingsSection id="profile" title="Profile" description="What others see." titleAs="h3">
          <SettingsRow label="Display name">
            <Input value={draft.name} onChange={(event) => change({ name: event.target.value })} />
          </SettingsRow>
          <SettingsRow label="About you" description="A sentence or two." stacked>
            <Textarea
              rows={2}
              value={draft.bio}
              onChange={(event) => change({ bio: event.target.value })}
            />
          </SettingsRow>
          <SettingsRow label="Show when I'm online" description="To people on your team.">
            <Switch checked={draft.status} onCheckedChange={(status) => change({ status })} />
          </SettingsRow>
        </SettingsSection>
        <SettingsSection id="alerts" title="Alerts" description="When to tell you." titleAs="h3">
          <SettingsRow label="Mentions" description="When someone writes your name.">
            <Switch checked={draft.mentions} onCheckedChange={(mentions) => change({ mentions })} />
          </SettingsRow>
          <SettingsRow label="Weekly digest" description="On Monday mornings.">
            <Switch checked={draft.digest} onCheckedChange={(digest) => change({ digest })} />
          </SettingsRow>
          <SettingsRow label="Sounds">
            <Switch checked={draft.sounds} onCheckedChange={(sounds) => change({ sounds })} />
          </SettingsRow>
        </SettingsSection>
        <SettingsSection id="security" title="Security" titleAs="h3">
          <SettingsRow label="Two-step sign-in" description="Asks for a code from your phone.">
            <Switch checked={draft.twoStep} onCheckedChange={(twoStep) => change({ twoStep })} />
          </SettingsRow>
        </SettingsSection>
        <SettingsSaveBar
          dirty={JSON.stringify(draft) !== JSON.stringify(saved)}
          warnOnLeave={false}
          onSave={async () => {
            await wait();
            setSaved(draft);
          }}
          onReset={() => setDraft(saved)}
        />
      </SettingsLayout>
    </section>
  );
}

function OneAtATime() {
  const [current, setCurrent] = useState("general");
  return (
    <SettingsLayout
      label="Workspace settings"
      sections={[
        { id: "general", label: "General" },
        { id: "danger", label: "Danger zone" },
      ]}
      current={current}
      onCurrentChange={setCurrent}
      className="min-h-64"
    >
      {current === "general" ? (
        <SettingsSection id="general" title="General" titleAs="h3">
          <SettingsRow label="Workspace name">
            <Input defaultValue="Small Hours" />
          </SettingsRow>
          <SettingsRow label="Public page" description="Anyone with the link can see it.">
            <Switch />
          </SettingsRow>
        </SettingsSection>
      ) : (
        <SettingsSection id="danger" title="Danger zone" titleAs="h3" danger>
          <SettingsRow label="Delete this workspace" description="This can't be undone.">
            <Button size="sm" variant="destructive">
              Delete
            </Button>
          </SettingsRow>
        </SettingsSection>
      )}
    </SettingsLayout>
  );
}

export function SettingsLayoutShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="An account"
        description="The list follows as you scroll. Change something, and the save bar slides up."
        className="block"
      >
        <Account />
      </Demo>
      <Demo
        title="One section at a time"
        description="Keep track of the current section yourself, or give each one a page of its own."
        className="block"
      >
        <OneAtATime />
      </Demo>
    </div>
  );
}
