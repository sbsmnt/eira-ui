"use client";

import { AnnouncementBanner, BannerCountdown } from "@eira/ui/components/announcement-banner";
import { Button } from "@eira/ui/components/button";
import { Megaphone } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function TopOfPage() {
  const [shown, setShown] = useState(true);
  return (
    <div className="overflow-hidden rounded-xl border bg-background">
      {shown && (
        <AnnouncementBanner
          icon={<Megaphone />}
          onDismiss={() => setShown(false)}
          messages={[
            <>
              Dark mode is here. <a href="#whats-new">See what's new</a>
            </>,
            <>
              We're in Lisbon on 12 May. <a href="#meetup">Come and say hello</a>
            </>,
            <>Free delivery on every order this week</>,
          ]}
        />
      )}
      <div className="grid gap-3 p-6">
        <p className="text-lg font-semibold">Small Hours Coffee</p>
        <p className="text-sm text-muted-foreground">Roasted on Mondays, at your door by Friday.</p>
        <div className="h-8">
          {!shown && (
            <Button size="sm" variant="outline" onClick={() => setShown(true)}>
              Show the banner again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Sale() {
  const [end] = useState(() => Date.now() + (2 * 24 * 3600 + 5 * 3600 + 90) * 1000);
  return (
    <AnnouncementBanner variant="gradient" dismissible={false} className="rounded-lg">
      The spring sale ends in <BannerCountdown to={end}>a moment</BannerCountdown>
    </AnnouncementBanner>
  );
}

export function AnnouncementBannerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Several messages"
        description="They take turns, and wait while you point at them. Close it, and the page slides up."
        className="block"
      >
        <TopOfPage />
      </Demo>
      <Demo
        title="Counting down"
        description="Put a countdown anywhere in the message. This one can't be closed."
        className="block"
      >
        <Sale />
      </Demo>
      <Demo
        title="Styles"
        description="Primary for news, neutral for small print, and warning for trouble ahead."
        className="grid grid-cols-[minmax(0,1fr)] gap-3"
      >
        <AnnouncementBanner className="rounded-lg">
          Version 2 is out. <a href="#release">Read the notes</a>
        </AnnouncementBanner>
        <AnnouncementBanner variant="neutral" className="rounded-lg border">
          We've updated our terms. <a href="#terms">See what changed</a>
        </AnnouncementBanner>
        <AnnouncementBanner variant="warning" label="Maintenance" className="rounded-lg">
          We'll be down for maintenance on Sunday from 02:00 to 03:00.
        </AnnouncementBanner>
      </Demo>
    </div>
  );
}
