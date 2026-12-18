"use client";

import { Badge } from "@eira/ui/components/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@eira/ui/components/breadcrumb";
import { Button } from "@eira/ui/components/button";
import { PageHeader } from "@eira/ui/components/page-header";
import { Skeleton } from "@eira/ui/components/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@eira/ui/components/tabs";
import { Coffee } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const rows = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];

export function PageHeaderShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Scroll down"
        description="Once the title has gone, a slim bar takes over with the main action."
        className="block"
      >
        <section
          aria-label="A page"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keyboard has to reach it
          tabIndex={0}
          className="h-96 overflow-y-auto rounded-xl border bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PageHeader
            sticky
            titleAs="h2"
            className="p-6"
            breadcrumb={
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink href="#shop">Shop</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Catalogues</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            }
            media={
              <div className="flex items-center justify-center bg-primary/12 text-primary">
                <Coffee className="size-1/2" />
              </div>
            }
            title="Spring catalogue"
            badge={<Badge variant="secondary">Draft</Badge>}
            description="48 products, last edited two hours ago."
            actions={
              <>
                <Button size="sm" variant="outline">
                  Share
                </Button>
                <Button size="sm">Publish</Button>
              </>
            }
            stickyActions={<Button size="sm">Publish</Button>}
          />
          <div aria-hidden="true" className="grid gap-3 px-6 pb-6">
            {rows.map((row) => (
              <Skeleton key={row} className="h-14 rounded-lg" />
            ))}
          </div>
        </section>
      </Demo>
      <Demo
        title="With tabs"
        description="Anything inside the header sits below the title."
        className="block"
      >
        <PageHeader
          titleAs="h2"
          title="Team"
          description="Who can see and change this workspace."
          actions={<Button size="sm">Invite people</Button>}
        >
          <Tabs defaultValue="members">
            <TabsList>
              <TabsTrigger value="members">Members</TabsTrigger>
              <TabsTrigger value="invites">Invites</TabsTrigger>
              <TabsTrigger value="roles">Roles</TabsTrigger>
            </TabsList>
          </Tabs>
        </PageHeader>
      </Demo>
    </div>
  );
}
