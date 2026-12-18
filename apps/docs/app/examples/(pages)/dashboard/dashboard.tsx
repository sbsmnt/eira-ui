"use client";

import { Avatar, AvatarFallback } from "@eira/ui/components/avatar";
import { Badge } from "@eira/ui/components/badge";
import { BarList } from "@eira/ui/components/bar-list";
import { Button } from "@eira/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@eira/ui/components/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  useChartAnimation,
} from "@eira/ui/components/chart";
import { Checkbox } from "@eira/ui/components/checkbox";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@eira/ui/components/command";
import { DataTable, type DataTableColumn } from "@eira/ui/components/data-table";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@eira/ui/components/empty";
import { Kbd } from "@eira/ui/components/kbd";
import { ListFeed, ListItem } from "@eira/ui/components/list";
import { type Notification, NotificationCenter } from "@eira/ui/components/notification-center";
import { PageHeader } from "@eira/ui/components/page-header";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@eira/ui/components/sheet";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@eira/ui/components/sidebar";
import { Stat } from "@eira/ui/components/stat";
import { Timeline, TimelineItem } from "@eira/ui/components/timeline";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { cn } from "@eira/ui/lib/utils";
import {
  ChartColumn,
  Coffee,
  LayoutDashboard,
  type LucideIcon,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { days, type Order, orders, products, type Status, statuses, sum } from "./data";

type Section = "overview" | "orders" | "products" | "customers" | "reports" | "settings";

const sections: { id: Section; label: string; icon: LucideIcon; badge?: string }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  {
    id: "orders",
    label: "Orders",
    icon: ShoppingBag,
    badge: String(orders.filter(({ status }) => status === "Paid").length),
  },
  { id: "products", label: "Products", icon: Package },
  { id: "customers", label: "Customers", icon: Users },
  { id: "reports", label: "Reports", icon: ChartColumn },
];

const euros = { style: "currency", currency: "EUR" } as const;
const wholeEuros = { ...euros, maximumFractionDigits: 0 };
const money = (amount: number) => new Intl.NumberFormat("en", euros).format(amount);
const shortDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

function StatusBadge({ status }: { status: Status }) {
  const variants = {
    Paid: "soft",
    Packed: "secondary",
    Shipped: "outline",
    Refunded: "destructive",
  } as const;
  return (
    <Badge size="sm" variant={variants[status]} dot={status === "Paid" ? "pulse" : false}>
      {status}
    </Badge>
  );
}

// ——— Navigation ———————————————————————————————————————————————————————————

function Navigation({
  section,
  onSection,
}: {
  section: Section;
  onSection: (section: Section) => void;
}) {
  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2.5 overflow-hidden p-1.5 whitespace-nowrap group-data-[collapsible=icon]/sidebar:p-0.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
            <Coffee className="size-4" />
          </span>
          <span className="grid leading-tight">
            <span className="text-sm font-semibold">Small Hours</span>
            <span className="text-xs text-muted-foreground">Coffee roasters</span>
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent aria-label="Small Hours">
        <SidebarGroup>
          <SidebarGroupLabel>Shop</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {sections.map(({ id, label, icon: Icon, badge }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton
                    isActive={section === id}
                    tooltip={label}
                    onClick={() => onSection(id)}
                  >
                    <Icon /> {label}
                    {badge && <SidebarMenuBadge>{badge}</SidebarMenuBadge>}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={section === "settings"}
              tooltip="Settings"
              onClick={() => onSection("settings")}
            >
              <Settings /> Settings
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
}

// ——— Sales ————————————————————————————————————————————————————————————————

const salesConfig = {
  revenue: { label: "This period", color: "var(--chart-1)" },
  before: { label: "Period before", color: "var(--muted-foreground)" },
} satisfies ChartConfig;

function SalesChart({ length }: { length: number }) {
  const now = useChartAnimation(0);
  const before = useChartAnimation(1);
  const data = useMemo(
    () =>
      days.slice(-length).map(({ date, revenue }, at) => ({
        date,
        revenue,
        before: days[days.length - length * 2 + at]?.revenue ?? 0,
      })),
    [length],
  );
  return (
    <ChartContainer config={salesConfig} className="aspect-auto h-72 w-full">
      <ComposedChart data={data} margin={{ left: 0, right: 8, top: 8 }} accessibilityLayer>
        <defs>
          <linearGradient id="fill-revenue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.4} />
            <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={32}
          tickFormatter={shortDate}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={52}
          tickFormatter={(value: number) => `€${value.toLocaleString("en")}`}
        />
        <ChartTooltip
          cursor={{ strokeDasharray: "3 3" }}
          content={
            <ChartTooltipContent
              indicator="line"
              labelFormatter={(_, rows) => shortDate(String(rows[0]?.payload?.date ?? ""))}
            />
          }
        />
        <Line
          dataKey="before"
          type="monotone"
          stroke="var(--color-before)"
          strokeOpacity={0.6}
          strokeDasharray="4 4"
          strokeWidth={1.5}
          dot={false}
          {...before}
        />
        <Area
          dataKey="revenue"
          type="monotone"
          fill="url(#fill-revenue)"
          stroke="var(--color-revenue)"
          strokeWidth={2}
          {...now}
        />
      </ComposedChart>
    </ChartContainer>
  );
}

// ——— Today ————————————————————————————————————————————————————————————————

const happenings = [
  { id: "a", name: "Ines Duarte", what: "bought two bags of Morning beans" },
  { id: "b", name: "Tom Becker", what: "left five stars on Night shift" },
  { id: "c", name: "Mina Solberg", what: "is back after three months" },
  { id: "d", name: "Joao Reis", what: "sent a gift card" },
  { id: "e", name: "Aisha Karim", what: "changed to whole beans" },
  { id: "f", name: "Leo Marchand", what: "asked about the Stone mug" },
];

function HappeningNow() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Happening now</CardTitle>
        <CardDescription>What people are up to in the shop.</CardDescription>
      </CardHeader>
      <CardContent>
        <ListFeed aria-label="Happening now" max={4} interval={3} className="h-58">
          {happenings.map(({ id, name, what }) => (
            <ListItem
              key={id}
              effect="pop"
              contentClassName="flex items-center gap-3 py-2.5 text-sm"
            >
              <Avatar size="sm">
                <AvatarFallback name={name} />
              </Avatar>
              <p className="min-w-0 truncate">
                <span className="font-medium">{name}</span>{" "}
                <span className="text-muted-foreground">{what}</span>
              </p>
            </ListItem>
          ))}
        </ListFeed>
      </CardContent>
    </Card>
  );
}

const chores = [
  "Roast 12 kg of Night shift",
  "Pack the five new orders",
  "Reply to the café in Leeds",
];

function ToDo() {
  const [done, setDone] = useState<string[]>([chores[0] as string]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>To do today</CardTitle>
        <CardDescription>
          {done.length === chores.length ? "All done." : `${chores.length - done.length} left`}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-1">
        {chores.map((chore, at) => (
          <label
            key={chore}
            htmlFor={`chore-${at}`}
            className="flex cursor-pointer items-center gap-3 py-2 text-sm"
          >
            <Checkbox
              id={`chore-${at}`}
              checked={done.includes(chore)}
              onCheckedChange={(checked) =>
                setDone(checked === true ? [...done, chore] : done.filter((each) => each !== chore))
              }
            />
            <span
              className={cn(
                "transition-colors",
                done.includes(chore) && "text-muted-foreground line-through",
              )}
            >
              {chore}
            </span>
          </label>
        ))}
      </CardContent>
    </Card>
  );
}

// ——— Orders ———————————————————————————————————————————————————————————————

function Orders({ onOpen }: { onOpen: (order: Order) => void }) {
  const [status, setStatus] = useState("all");
  const columns: DataTableColumn<Order>[] = [
    {
      id: "id",
      header: "Order",
      sortable: true,
      hideable: false,
      cell: (order) => (
        <button
          type="button"
          onClick={() => onOpen(order)}
          className="cursor-pointer rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {order.id}
        </button>
      ),
    },
    { id: "customer", header: "Customer", sortable: true },
    { id: "city", header: "City", sortable: true },
    { id: "date", header: "Date", sortable: true, cell: (order) => shortDate(order.date) },
    { id: "status", header: "Status", cell: (order) => <StatusBadge status={order.status} /> },
    {
      id: "total",
      header: "Total",
      align: "right",
      sortable: true,
      cell: (order) => money(order.total),
    },
  ];
  return (
    <DataTable
      data={orders}
      columns={columns}
      getRowId={(order) => order.id}
      label="Orders"
      noun={["order", "orders"]}
      pageSize={8}
      searchPlaceholder="Search orders…"
      filter={status === "all" ? undefined : (order) => order.status === status}
      toolbar={
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          value={status}
          onValueChange={(next: string) => next && setStatus(next)}
          aria-label="Status"
          className="max-w-full overflow-x-auto"
        >
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          {statuses.map((each) => (
            <ToggleGroupItem key={each} value={each}>
              {each}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      }
    />
  );
}

function OrderSheet({ order, onClose }: { order: Order | null; onClose: () => void }) {
  // Keeps showing the last one while the sheet slides away.
  const [last, setLast] = useState(order);
  if (order && order !== last) setLast(order);
  const step = last ? ["Paid", "Packed", "Shipped"].indexOf(last.status) : 0;
  const steps = ["Paid", "Packed", "Shipped"];
  return (
    <Sheet open={order !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        {last && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-3">
                {last.id} <StatusBadge status={last.status} />
              </SheetTitle>
              <SheetDescription>
                {last.customer}, {last.city} · {shortDate(last.date)}
              </SheetDescription>
            </SheetHeader>
            <SheetBody className="grid content-start gap-8">
              <dl className="grid gap-3 text-sm">
                {last.items.map(({ name, price, quantity }) => (
                  <div key={name} className="flex justify-between gap-4">
                    <dt>
                      {name} <span className="text-muted-foreground">× {quantity}</span>
                    </dt>
                    <dd className="tabular-nums">{money(price * quantity)}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-4 border-t pt-3 font-semibold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{money(last.total)}</dd>
                </div>
              </dl>
              {last.status === "Refunded" ? (
                <p className="text-sm text-muted-foreground">
                  The money went back to {last.customer.split(" ")[0]}.
                </p>
              ) : (
                <Timeline key={last.id}>
                  {steps.map((title, at) => (
                    <TimelineItem
                      key={title}
                      title={title}
                      status={
                        at < step || step === 2 ? "complete" : at === step ? "current" : "upcoming"
                      }
                    />
                  ))}
                </Timeline>
              )}
            </SheetBody>
            <SheetFooter>
              <SheetClose asChild>
                <Button variant="outline">Close</Button>
              </SheetClose>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ——— The page —————————————————————————————————————————————————————————————

const periods = { "7": "7 days", "30": "30 days", "90": "90 days" } as const;

function Overview({ onOrder }: { onOrder: (order: Order) => void }) {
  const [period, setPeriod] = useState<keyof typeof periods>("30");
  const length = Number(period);
  const now = days.slice(-length);
  const before = days.slice(-length * 2, -length);
  const change = (value: (list: typeof days) => number) => value(now) / value(before) - 1;
  const average = (list: typeof days) => sum(list, "revenue") / sum(list, "orders");
  const refunds = (list: typeof days) => sum(list, "refunds") / sum(list, "orders");
  // Up to fifteen points, however long the period is.
  const step = Math.ceil(length / 15);
  const line = (value: (list: typeof days) => number) =>
    Array.from({ length: Math.floor(length / step) }, (_, at) =>
      value(now.slice(at * step, (at + 1) * step)),
    );
  const label = `vs the ${periods[period]} before`;
  const revenue = (list: typeof days) => sum(list, "revenue");
  const count = (list: typeof days) => sum(list, "orders");

  return (
    <>
      <PageHeader
        title="Good morning, Rita"
        description="Here's how the shop is doing."
        sticky
        actions={
          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            value={period}
            onValueChange={(next: string) => next && setPeriod(next as keyof typeof periods)}
            aria-label="Period"
          >
            {Object.entries(periods).map(([value, name]) => (
              <ToggleGroupItem key={value} value={value}>
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Revenue"
          value={revenue(now)}
          format={wholeEuros}
          locale="en"
          change={change(revenue)}
          changeLabel={label}
          data={line(revenue)}
        />
        <Stat
          label="Orders"
          value={count(now)}
          locale="en"
          change={change(count)}
          changeLabel={label}
          data={line(count)}
        />
        <Stat
          label="Average order"
          value={average(now)}
          format={euros}
          locale="en"
          change={change(average)}
          changeLabel={label}
          data={line(average)}
        />
        <Stat
          label="Refunds"
          value={refunds(now)}
          format={{ style: "percent", minimumFractionDigits: 1 }}
          locale="en"
          invert
          change={change(refunds)}
          changeLabel={label}
          data={line(refunds)}
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="min-w-0 xl:col-span-2">
          <CardHeader>
            <CardTitle>Sales</CardTitle>
            <CardDescription>Each day, with the period before as a dashed line.</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesChart length={length} />
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Best sellers</CardTitle>
            <CardDescription>By revenue, over {periods[period]}.</CardDescription>
          </CardHeader>
          <CardContent>
            <BarList
              data={products.map(({ name, share }) => ({
                name,
                value: Math.round(revenue(now) * share),
              }))}
              format={wholeEuros}
              locale="en"
            />
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <HappeningNow />
        </div>
        <ToDo />
      </div>
      <section aria-labelledby="latest-orders" className="grid min-w-0 gap-4">
        <h2 id="latest-orders" className="text-lg font-semibold">
          Latest orders
        </h2>
        <Orders onOpen={onOrder} />
      </section>
    </>
  );
}

const HOUR = 3_600_000;

/** Counted back from now. They're only drawn once the inbox is opened, so never on the server. */
function firstNotifications(): Notification[] {
  const now = Date.now();
  return [
    {
      id: "1",
      title: "Night shift is running low",
      description: "Enough for about two days.",
      time: now - HOUR / 4,
    },
    {
      id: "2",
      title: "Five orders to pack",
      description: "The courier comes at four.",
      time: now - HOUR * 2,
    },
    {
      id: "3",
      title: "Best Saturday this year",
      description: "54 orders, most of them before noon.",
      time: now - HOUR * 30,
      read: true,
    },
  ];
}

export function Dashboard() {
  const [section, setSection] = useState<Section>("overview");
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [notifications, setNotifications] = useState(firstNotifications);
  const current = sections.find(({ id }) => id === section)?.label ?? "Settings";

  const go = (next: Section) => {
    setSection(next);
    setMenu(false);
  };
  const run = (action: () => void) => {
    setSearching(false);
    action();
  };

  return (
    <SidebarProvider>
      <div className="flex h-[calc(100dvh-var(--strip))] bg-background">
        <Sidebar
          collapsible="icon"
          width="15rem"
          aria-label="Main"
          className="hidden border-r bg-surface lg:flex"
        >
          <Navigation section={section} onSection={go} />
        </Sidebar>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <span className="hidden lg:block">
              <SidebarTrigger />
            </span>
            <Sheet side="left" open={menu} onOpenChange={setMenu}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Menu" className="lg:hidden">
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader className="sr-only">
                  <SheetTitle>Menu</SheetTitle>
                  <SheetDescription>The shop's pages.</SheetDescription>
                </SheetHeader>
                <div className="flex min-h-0 flex-1 flex-col p-3">
                  <Navigation section={section} onSection={go} />
                </div>
              </SheetContent>
            </Sheet>
            <button
              type="button"
              onClick={() => setSearching(true)}
              className="mr-auto flex h-9 w-full max-w-72 cursor-pointer items-center gap-2 rounded-md border bg-surface px-3 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Search className="size-4" />
              <span className="flex-1 truncate text-left">Search orders and pages</span>
              <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
            </button>
            <NotificationCenter
              notifications={notifications}
              onMarkRead={(ids) =>
                setNotifications((all) =>
                  all.map((each) => (ids.includes(each.id) ? { ...each, read: true } : each)),
                )
              }
              onDismiss={(id) => setNotifications((all) => all.filter((each) => each.id !== id))}
            />
            <Avatar size="sm">
              <AvatarFallback name="Rita Moura" />
            </Avatar>
          </header>

          {/* Its own key, so each page starts at the top. */}
          <main key={section} className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 p-4 sm:p-6">
              {section === "overview" && <Overview onOrder={setOrder} />}
              {section === "orders" && (
                <>
                  <PageHeader
                    title="Orders"
                    description={`${orders.length} from the last week. Open one to see where it is.`}
                  />
                  <Orders onOpen={setOrder} />
                </>
              )}
              {section !== "overview" && section !== "orders" && (
                <Empty className="min-h-[60vh]">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Coffee />
                    </EmptyMedia>
                    <EmptyTitle>{current} isn't part of this example</EmptyTitle>
                    <EmptyDescription>Overview and Orders are the two that work.</EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button onClick={() => go("overview")}>Back to the overview</Button>
                  </EmptyContent>
                </Empty>
              )}
            </div>
          </main>
        </div>
      </div>

      <OrderSheet order={order} onClose={() => setOrder(null)} />
      <CommandDialog
        open={searching}
        onOpenChange={setSearching}
        shortcut="k"
        title="Search"
        description="Find an order or a page."
      >
        <CommandInput placeholder="Search orders and pages…" />
        <CommandList>
          <CommandEmpty>Nothing found.</CommandEmpty>
          <CommandGroup heading="Pages">
            {sections.map(({ id, label, icon: Icon }) => (
              <CommandItem key={id} value={label} onSelect={() => run(() => go(id))}>
                <Icon /> {label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Orders">
            {orders.slice(0, 12).map((each) => (
              <CommandItem
                key={each.id}
                value={`${each.id} ${each.customer}`}
                onSelect={() => run(() => setOrder(each))}
              >
                <ShoppingBag /> {each.id} · {each.customer}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </SidebarProvider>
  );
}
