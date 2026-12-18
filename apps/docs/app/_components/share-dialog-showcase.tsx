"use client";

import { Button } from "@eira/ui/components/button";
import {
  ShareDialog,
  type ShareInvite,
  type ShareOption,
  SharePanel,
  type SharePerson,
} from "@eira/ui/components/share-dialog";
import { Share2 } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const team: SharePerson[] = [
  {
    id: "ana",
    name: "Ana Prata",
    email: "ana@lantern.example",
    role: "edit",
    owner: true,
    you: true,
  },
  { id: "tom", name: "Tom Reis", email: "tom@lantern.example", role: "edit" },
  { id: "ines", name: "Inês Luz", email: "ines@lantern.example", role: "comment" },
];

const pause = () => new Promise((resolve) => setTimeout(resolve, 800));

/** Keeps who has access in memory, where an app would save it. */
function useSharing(initial: SharePerson[]) {
  const [people, setPeople] = useState(initial);
  const [access, setAccess] = useState("invited");
  const [linkRole, setLinkRole] = useState("view");
  return {
    people,
    access,
    onAccessChange: setAccess,
    linkRole,
    onLinkRoleChange: setLinkRole,
    onInvite: async ({ emails, role }: ShareInvite) => {
      await pause();
      setPeople((all) => [
        ...all,
        ...emails.map((email) => ({ id: email, name: email, email, role, pending: true })),
      ]);
    },
    onRoleChange: (id: string, role: string) =>
      setPeople((all) => all.map((each) => (each.id === id ? { ...each, role } : each))),
    onRemove: (id: string) => setPeople((all) => all.filter((each) => each.id !== id)),
  };
}

function Sharing() {
  const sharing = useSharing(team);
  return (
    <ShareDialog {...sharing} name="Summer plan" link="https://lantern.example/p/summer-plan">
      <Button>
        <Share2 /> Share
      </Button>
    </ShareDialog>
  );
}

const roles: ShareOption[] = [
  { value: "guest", label: "Guest", description: "Sees the boards they're added to" },
  { value: "member", label: "Member", description: "Sees and changes every board" },
  { value: "admin", label: "Admin", description: "Also manages people and billing" },
];

const access: ShareOption[] = [
  { value: "invited", label: "Only people invited", description: "The link won't work for others" },
  { value: "company", label: "Anyone at Lantern", description: "They need to sign in first" },
  { value: "public", label: "Anyone with the link", description: "No need to sign in" },
];

function OnAPage() {
  const sharing = useSharing([
    { ...(team[0] as SharePerson), role: "admin" },
    { ...(team[1] as SharePerson), role: "member" },
    {
      id: "rui",
      name: "rui@wren.example",
      email: "rui@wren.example",
      role: "guest",
      pending: true,
    },
  ]);
  return (
    <SharePanel
      {...sharing}
      roles={roles}
      defaultRole="member"
      accessOptions={access}
      linkRole={undefined}
      link="https://lantern.example/join"
      className="max-w-lg rounded-xl border bg-surface p-5"
    />
  );
}

function Failing() {
  return (
    <SharePanel
      people={team.slice(0, 1)}
      onInvite={async () => {
        await pause();
        throw new Error("No connection");
      }}
      className="max-w-lg rounded-xl border bg-surface p-5"
    />
  );
}

export function ShareDialogShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Sharing a file"
        description="Paste a few addresses at once, choose what they can do, or open the link to everyone."
      >
        <Sharing />
      </Demo>
      <Demo
        title="On a page"
        description="SharePanel is the inside on its own. These roles and choices are made up for it."
      >
        <OnAPage />
      </Demo>
      <Demo
        title="Just looking"
        description="Without handlers it's a plain list, for someone who can't change anything."
      >
        <SharePanel people={team} className="max-w-sm rounded-xl border bg-surface p-5" />
      </Demo>
      <Demo title="When it doesn't work" description="The addresses stay, ready to try again.">
        <Failing />
      </Demo>
    </div>
  );
}
