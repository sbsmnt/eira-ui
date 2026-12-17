"use client";

import { Button } from "@eira/ui/components/button";
import {
  type Notification,
  NotificationCenter,
  NotificationList,
} from "@eira/ui/components/notification-center";
import { CreditCard, FileText, MessageSquare, Package, UserPlus } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Media({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid size-8 place-items-center rounded-full bg-muted text-foreground [&_svg]:size-4">
      {children}
    </span>
  );
}

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

function startingNotifications(): Notification[] {
  return [
    {
      id: "order",
      title: "Order #1042 shipped",
      description: "2 items are on their way to Lisbon.",
      time: minutesAgo(4),
      media: (
        <Media>
          <Package />
        </Media>
      ),
    },
    {
      id: "comment",
      title: "New comment on Spring sale",
      description: "“Can we move the send time to 9am?”",
      time: minutesAgo(95),
      media: (
        <Media>
          <MessageSquare />
        </Media>
      ),
    },
    {
      id: "payout",
      title: "Payout of €1,240 sent",
      time: minutesAgo(60 * 26),
      read: true,
      media: (
        <Media>
          <CreditCard />
        </Media>
      ),
    },
    {
      id: "report",
      title: "Weekly report is ready",
      description: "Open rate up 4% on last week.",
      time: minutesAgo(60 * 24 * 4),
      read: true,
      media: (
        <Media>
          <FileText />
        </Media>
      ),
    },
  ];
}

const arrivals = [
  { title: "Sam joined your workspace", icon: <UserPlus /> },
  { title: "Order #1043 placed", icon: <Package /> },
  { title: "New comment on Newsletter", icon: <MessageSquare /> },
];

/** Notifications kept in state, as an app would keep them. */
function useInbox() {
  const [notifications, setNotifications] = useState(startingNotifications);
  const [sent, setSent] = useState(0);
  return {
    notifications,
    onMarkRead: (ids: string[]) =>
      setNotifications((current) =>
        current.map((notification) =>
          ids.includes(notification.id) ? { ...notification, read: true } : notification,
        ),
      ),
    onDismiss: (id: string) =>
      setNotifications((current) => current.filter((notification) => notification.id !== id)),
    arrive: () => {
      const next = arrivals[sent % arrivals.length];
      if (!next) return;
      setSent((count) => count + 1);
      setNotifications((current) => [
        {
          id: `new-${Date.now()}`,
          title: next.title,
          time: new Date(),
          media: <Media>{next.icon}</Media>,
        },
        ...current,
      ]);
    },
  };
}

function Header() {
  const { arrive, ...inbox } = useInbox();
  return (
    <div className="grid w-full max-w-2xl gap-6">
      <div className="flex items-center justify-between rounded-lg border bg-surface px-4 py-2">
        <span className="text-sm font-semibold">Acme Studio</span>
        <NotificationCenter {...inbox} />
      </div>
      <Button variant="outline" size="sm" className="justify-self-center" onClick={arrive}>
        Send a notification
      </Button>
    </div>
  );
}

function Inbox() {
  const { arrive: _, ...inbox } = useInbox();
  return (
    <div className="w-full max-w-md overflow-hidden rounded-lg border bg-surface">
      <NotificationList {...inbox} title="Inbox" />
    </div>
  );
}

export function NotificationCenterShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="In a header"
        description="Send a notification and the bell rings while its count rolls up. Open it to read by day, switch to Unread, mark one or all as read, or dismiss one; on a touch screen, swipe it away."
      >
        <Header />
      </Demo>
      <Demo
        title="Inbox page"
        description="NotificationList is the same inbox without the bell, for a page of its own."
      >
        <Inbox />
      </Demo>
    </div>
  );
}
