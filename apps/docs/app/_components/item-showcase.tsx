"use client";

import { Avatar, AvatarFallback } from "@eira/ui/components/avatar";
import { Badge } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import {
  Item,
  ItemActions,
  ItemChevron,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@eira/ui/components/item";
import { Switch } from "@eira/ui/components/switch";
import { toast } from "@eira/ui/components/toast";
import { Bell, FileText, Moon, MoreHorizontal, ShieldCheck, Trash2 } from "lucide-react";
import { Fragment } from "react";
import { Demo } from "~/app/_components/demo";

const files = [
  ["Brand guidelines.pdf", "2.4 MB · edited 2 days ago"],
  ["Motion tokens.json", "8 KB · edited yesterday"],
  ["Launch notes.md", "14 KB · edited just now"],
] as const;

export function ItemShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Settings rows"
        description="Media, text and a control in one row. As links, rows lift a little under the pointer and the chevron nudges forward."
        className="grid gap-3"
      >
        <Item variant="outline">
          <ItemMedia variant="icon">
            <Bell />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Notifications</ItemTitle>
            <ItemDescription>Mentions, replies and review requests.</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Switch defaultChecked aria-label="Notifications" />
          </ItemActions>
        </Item>
        <Item variant="outline">
          <ItemMedia variant="icon">
            <Moon />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Quiet hours</ItemTitle>
            <ItemDescription>Pause notifications from 22:00 to 07:00.</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Switch aria-label="Quiet hours" />
          </ItemActions>
        </Item>
        <Item variant="outline" asChild>
          <a href="#item">
            <ItemMedia variant="icon">
              <ShieldCheck />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>
                Two-factor authentication{" "}
                <Badge variant="soft" size="sm">
                  On
                </Badge>
              </ItemTitle>
              <ItemDescription>Using an authenticator app.</ItemDescription>
            </ItemContent>
            <ItemChevron />
          </a>
        </Item>
      </Demo>
      <Demo
        title="A file list"
        description="In an ItemGroup, rows read as a list. Hover a row, or tab into it: its actions slide in. On touch screens they always show."
        className="block"
      >
        <ItemGroup className="rounded-lg border">
          {files.map(([name, meta], index) => (
            <Fragment key={name}>
              {index > 0 && <ItemSeparator />}
              <Item size="sm">
                <ItemMedia variant="icon">
                  <FileText />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{name}</ItemTitle>
                  <ItemDescription>{meta}</ItemDescription>
                </ItemContent>
                <ItemActions reveal>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Delete ${name}`}
                    onClick={() => toast(`${name} moved to the bin`)}
                  >
                    <Trash2 />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`More for ${name}`}
                  >
                    <MoreHorizontal />
                  </Button>
                </ItemActions>
              </Item>
            </Fragment>
          ))}
        </ItemGroup>
        <Item variant="muted" size="sm" className="mt-3">
          <ItemMedia>
            <Avatar size="sm">
              <AvatarFallback name="Alex Rivera" />
            </Avatar>
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Alex Rivera shared 3 files</ItemTitle>
          </ItemContent>
          <ItemActions>
            <Button size="sm" variant="outline">
              Open
            </Button>
          </ItemActions>
        </Item>
      </Demo>
    </div>
  );
}
