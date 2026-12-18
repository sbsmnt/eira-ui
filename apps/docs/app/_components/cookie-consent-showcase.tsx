"use client";

import { Badge } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import {
  ConsentGate,
  type CookieCategory,
  CookieConsent,
  useCookieConsent,
} from "@eira/ui/components/cookie-consent";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

// Each example keeps its own answer. A site only needs the usual one.
const CARD = "eira-demo-cookies";
const BAR = "eira-demo-cookies-bar";
const VIDEO = "eira-demo-cookies-video";

const names: Record<string, string> = {
  necessary: "Necessary",
  preferences: "Preferences",
  analytics: "Statistics",
  marketing: "Marketing",
};

function Card() {
  const [shown, setShown] = useState(false);
  const { choices, allows, openSettings } = useCookieConsent(CARD);
  return (
    <div className="grid justify-items-center gap-5">
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => (shown ? openSettings() : setShown(true))}>
          {shown ? "Cookie settings" : "Ask about cookies"}
        </Button>
      </div>
      <ul aria-label="Allowed cookies" className="flex flex-wrap justify-center gap-2">
        {Object.entries(names).map(([id, name]) => (
          <li key={id}>
            <Badge variant={allows(id) ? "primary" : "outline"}>
              {name}: {choices ? (allows(id) ? "yes" : "no") : "not asked"}
            </Badge>
          </li>
        ))}
      </ul>
      {shown && <CookieConsent storageKey={CARD} policyHref="#" />}
    </div>
  );
}

const two: CookieCategory[] = [
  { id: "necessary", label: "Necessary", description: "Remember your basket.", required: true },
  { id: "analytics", label: "Statistics", description: "Count which pages people read." },
];

function Bar() {
  const [shown, setShown] = useState(false);
  const { openSettings } = useCookieConsent(BAR);
  return (
    <>
      <Button variant="outline" onClick={() => (shown ? openSettings() : setShown(true))}>
        {shown ? "Cookie settings" : "Show the bar"}
      </Button>
      {shown && (
        <CookieConsent
          variant="bar"
          storageKey={BAR}
          categories={two}
          title="May we count your visit?"
          description="It tells us which pages are useful. The shop works just as well without."
        />
      )}
    </>
  );
}

function Video() {
  const { allows, setChoice } = useCookieConsent(VIDEO);
  return (
    <div className="grid w-full max-w-md gap-3">
      <ConsentGate
        storageKey={VIDEO}
        category="marketing"
        title="A film from Lantern"
        description="Playing it lets Lantern use its own cookies."
      >
        <div className="grid min-h-48 place-content-center justify-items-center gap-2 rounded-lg bg-linear-to-br from-indigo-500 to-fuchsia-600 p-6 text-white">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-10">
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
          </svg>
          <p className="text-sm font-medium">The film goes here</p>
        </div>
      </ConsentGate>
      {allows("marketing") && (
        <Button
          size="sm"
          variant="ghost"
          className="justify-self-center"
          onClick={() => setChoice("marketing", false)}
        >
          Take it back
        </Button>
      )}
    </div>
  );
}

export function CookieConsentShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Asking"
        description="A card in the corner. Both answers look the same, and nothing optional is on until it's chosen."
      >
        <Card />
      </Demo>
      <Demo
        title="Along the bottom"
        description="The same question as a bar, with your own words and categories."
      >
        <Bar />
      </Demo>
      <Demo
        title="Holding something back"
        description="A video or a map from another site waits inside a ConsentGate until it's allowed."
      >
        <Video />
      </Demo>
    </div>
  );
}
