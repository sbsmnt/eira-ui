# Recipes

Starting points for common screens. Install what each one imports, then adapt it. The import paths
assume the default aliases; check `components.json`.

## App setup

Once, around the whole app. In Next.js, this is a client component used in `app/layout.tsx`.

```tsx
"use client";

import { MotionConfig } from "motion/react";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster />
    </MotionConfig>
  );
}
```

Installing a component adds the tokens it needs but keeps the app's own colours. For Eira's palette,
run `npx shadcn@latest add @eira/theme`. It replaces the app's colours, so ask first, unless they're
still the ones a new app starts with.

Dark mode is a `dark` class on `<html>`, which the app has to set. To follow the system, install
`next-themes` and wrap the app in `<ThemeProvider attribute="class">`, with `suppressHydrationWarning`
on `<html>`. A new Next.js app also has a `@media (prefers-color-scheme: dark)` block in its CSS.
Remove it, or the page goes dark while the components stay light.

## A form with a schema

```tsx
"use client";

import { z } from "zod";
import { Form, FormField, FormSubmit, useForm } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

const schema = z.object({
  name: z.string().min(1, "Give the project a name."),
  about: z.string().max(200, "Keep it under 200 letters."),
});

export function NewProject({
  create,
}: {
  create: (project: z.infer<typeof schema>) => Promise<{ taken: boolean }>;
}) {
  const form = useForm({
    schema,
    defaultValues: { name: "", about: "" },
    onSubmit: async (project) => {
      const { taken } = await create(project);
      // Errors from the server show on their fields.
      if (taken) return { errors: { name: "That name is taken." } };
      toast.success("Project created");
    },
  });
  return (
    <Form form={form} className="grid gap-5">
      <FormField
        form={form}
        name="name"
        label="Name"
        required
        render={(field) => <Input {...field} />}
      />
      <FormField
        form={form}
        name="about"
        label="About"
        description="Shown to your team."
        render={(field) => <Textarea {...field} />}
      />
      <FormSubmit form={form}>Create project</FormSubmit>
    </Form>
  );
}
```

## A form with other controls

Only text fields take `{...field}`. A number or a date starts as `null`, so the schema has to let
that in and turn it away when it's sent. Leave `onBlur` off `DatePicker`: opening the calendar leaves
the button, and the error would show too early.

```tsx
"use client";

import { z } from "zod";
import { Combobox } from "@/components/ui/combobox";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DatePicker } from "@/components/ui/date-picker";
import { Form, FormField, FormSubmit, useForm } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

/** Starts empty, but has to be filled in. */
function filledIn<T extends z.ZodType>(type: T, message: string) {
  return type.nullable().transform((value, context) => {
    if (value !== null) return value;
    context.addIssue({ code: "custom", message });
    return z.NEVER;
  });
}

const schema = z.object({
  customer: z.string().min(1, "Choose a customer."),
  total: filledIn(z.number().positive("Enter a total above €0."), "Enter the total, like 48.50."),
  due: filledIn(z.date(), "Pick the day it's due."),
  method: z.enum(["courier", "post"]),
});

const empty: z.input<typeof schema> = { customer: "", total: null, due: null, method: "courier" };

export function NewOrder({
  customers,
  create,
}: {
  customers: { value: string; label: string }[];
  create: (order: z.output<typeof schema>) => Promise<void>;
}) {
  const form = useForm({ schema, defaultValues: empty, onSubmit: create });
  return (
    <Form form={form}>
      <FormField
        form={form}
        name="customer"
        label="Customer"
        required
        render={({ value, onChange, onBlur }) => (
          <Combobox
            options={customers}
            value={value || null}
            onValueChange={(next) => onChange(next ?? "")}
            onBlur={onBlur}
          />
        )}
      />
      <FormField
        form={form}
        name="total"
        label="Total"
        required
        render={({ value, onChange, onBlur }) => (
          <CurrencyInput
            currency="EUR"
            locale="en-IE"
            value={value}
            onValueChange={(next) => onChange(next)}
            onBlur={onBlur}
          />
        )}
      />
      <FormField
        form={form}
        name="due"
        label="Due"
        required
        render={({ value, onChange }) => (
          <DatePicker locale="en-IE" value={value} onValueChange={(next) => onChange(next)} />
        )}
      />
      <FormField
        form={form}
        name="method"
        label="Delivery"
        render={({ value, onChange }) => (
          <RadioGroup
            value={value}
            onValueChange={(next) => onChange(next === "post" ? "post" : "courier")}
          >
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="courier" /> Courier
            </label>
            <label className="flex items-center gap-2 text-sm">
              <RadioGroupItem value="post" /> Post
            </label>
          </RadioGroup>
        )}
      />
      <FormSubmit form={form}>Save order</FormSubmit>
    </Form>
  );
}
```

## One field without a schema

```tsx
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function EmailField({ error }: { error?: string }) {
  return (
    <Field invalid={Boolean(error)} required>
      <FieldLabel>Email</FieldLabel>
      <Input type="email" name="email" autoComplete="email" />
      <FieldDescription>We only use it to sign you in.</FieldDescription>
      <FieldError>{error}</FieldError>
    </Field>
  );
}
```

## Confirming something hard to undo

When `onClick` returns a promise, the dialog waits for it. It closes if that works, and shakes and
stays open if it fails.

```tsx
"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function DeleteProject({ name, remove }: { name: string; remove: () => Promise<void> }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Delete project</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Its files go too. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={remove}>
            Delete project
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

## Details in a side panel

```tsx
"use client";

import { Button } from "@/components/ui/button";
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
} from "@/components/ui/sheet";

export function Details({ children }: { children: React.ReactNode }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Details</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Order 1042</SheetTitle>
          <SheetDescription>Placed on 3 March.</SheetDescription>
        </SheetHeader>
        <SheetBody>{children}</SheetBody>
        <SheetFooter>
          <SheetClose asChild>
            <Button>Done</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
```

## Records to filter and open

`DataTable` has no row click, so make the first column a button. The sheet has no trigger here, so it
has to be told where focus goes when it closes. To let an empty state clear the search, turn off the
table's own with `search={false}` and do it in `filter`.

```tsx
"use client";

import { useCallback, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle";

type Order = { id: string; customer: string; date: string; sent: boolean; total: string };

export function Orders({ orders }: { orders: Order[] }) {
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false);
  // Kept after closing, so the sheet isn't empty while it slides out.
  const [order, setOrder] = useState<Order>();
  const opener = useRef<HTMLButtonElement>(null);

  // A new function would go back to the first page, so it only changes with the status.
  const filter = useCallback(
    (row: Order) => status === "all" || row.sent === (status === "sent"),
    [status],
  );

  const columns: DataTableColumn<Order>[] = [
    {
      id: "id",
      header: "Order",
      sortable: true,
      cell: (row) => (
        <Button
          variant="link"
          onClick={(event) => {
            opener.current = event.currentTarget;
            setOrder(row);
            setOpen(true);
          }}
        >
          {row.id}
        </Button>
      ),
    },
    { id: "customer", header: "Customer", sortable: true },
    // Hidden on phones, so the total fits. The sheet has them.
    { id: "date", header: "Date", sortable: true, className: "max-sm:hidden" },
    {
      id: "sent",
      header: "Status",
      className: "max-sm:hidden",
      cell: ({ sent }) => (
        <Badge variant={sent ? "outline" : "primary"}>{sent ? "Sent" : "New"}</Badge>
      ),
    },
    { id: "total", header: "Total", align: "right" },
  ];

  return (
    <>
      <DataTable
        data={orders}
        columns={columns}
        getRowId={({ id }) => id}
        label="Orders"
        noun={["order", "orders"]}
        filter={filter}
        toolbar={
          <ToggleGroup
            type="single"
            size="sm"
            aria-label="Status"
            value={status}
            // Pressing the chosen one again gives "".
            onValueChange={(next) => setStatus(next || "all")}
          >
            <ToggleGroupItem value="all">All</ToggleGroupItem>
            <ToggleGroupItem value="new">New</ToggleGroupItem>
            <ToggleGroupItem value="sent">Sent</ToggleGroupItem>
          </ToggleGroup>
        }
      />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }}
        >
          <SheetHeader>
            <SheetTitle>Order {order?.id}</SheetTitle>
            <SheetDescription>{order?.customer}</SheetDescription>
          </SheetHeader>
          <SheetBody>
            {order?.date}, {order?.total}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  );
}
```

## Settings

```tsx
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  SettingsLayout,
  SettingsRow,
  SettingsSaveBar,
  SettingsSection,
} from "@/components/ui/settings-layout";
import { Switch } from "@/components/ui/switch";

type Settings = { name: string; digest: boolean };

export function SettingsPage({
  saved,
  save,
}: {
  saved: Settings;
  save: (settings: Settings) => Promise<void>;
}) {
  const [settings, setSettings] = useState(saved);
  const dirty = settings.name !== saved.name || settings.digest !== saved.digest;
  return (
    <SettingsLayout
      sections={[
        { id: "profile", label: "Profile" },
        { id: "email", label: "Email" },
      ]}
    >
      <SettingsSection id="profile" title="Profile" description="What others see.">
        <SettingsRow label="Display name">
          <Input
            value={settings.name}
            onChange={(event) => setSettings({ ...settings, name: event.target.value })}
          />
        </SettingsRow>
      </SettingsSection>
      <SettingsSection id="email" title="Email">
        <SettingsRow label="Weekly summary" description="Every Monday morning.">
          <Switch
            checked={settings.digest}
            onCheckedChange={(digest) => setSettings({ ...settings, digest })}
          />
        </SettingsRow>
      </SettingsSection>
      <SettingsSaveBar
        dirty={dirty}
        onSave={() => save(settings)}
        onReset={() => setSettings(saved)}
      />
    </SettingsLayout>
  );
}
```

## A dashboard

`change` is a fraction: `0.124` is +12.4%. Use `invert` where down is good.

```tsx
"use client";

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  useChartAnimation,
} from "@/components/ui/chart";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";

const config = { orders: { label: "Orders", color: "var(--chart-1)" } } satisfies ChartConfig;

export function Dashboard({ data }: { data: { month: string; orders: number }[] }) {
  const animation = useChartAnimation();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 p-6">
      <PageHeader
        title="Overview"
        description="The last six months."
        actions={<Button variant="outline">Export</Button>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Revenue"
          value={48210}
          format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
          change={0.124}
          changeLabel="vs last month"
        />
        <Stat label="Orders" value={1284} change={0.031} changeLabel="vs last month" />
        <Stat label="Returns" value={38} change={-0.08} changeLabel="vs last month" invert />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Orders</CardTitle>
          <CardDescription>By month</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={config} className="aspect-auto h-64 w-full">
            <BarChart data={data}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="orders" fill="var(--color-orders)" radius={4} {...animation} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
```

## Records, with loading, empty and error states

```tsx
"use client";

import { FileText, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

type Invoice = { id: string; customer: string; paid: boolean; amount: number };

// A fixed locale, so the server and the browser write the same.
const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

const columns: DataTableColumn<Invoice>[] = [
  { id: "customer", header: "Customer", sortable: true },
  {
    id: "paid",
    header: "Status",
    cell: ({ paid }) => (
      <Badge variant={paid ? "soft" : "outline"}>{paid ? "Paid" : "Waiting"}</Badge>
    ),
  },
  {
    id: "amount",
    header: "Amount",
    align: "right",
    sortable: true,
    cell: ({ amount }) => money.format(amount),
  },
];

export function Invoices({
  invoices,
  failed,
  retry,
}: {
  /** Undefined while loading. */
  invoices?: Invoice[];
  failed?: boolean;
  retry: () => void;
}) {
  if (failed) {
    return (
      <Alert variant="destructive">
        <TriangleAlert />
        <AlertTitle>The invoices didn't load</AlertTitle>
        <AlertDescription>
          <p>Check your connection, then try again.</p>
          <Button size="sm" variant="outline" onClick={retry}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  if (!invoices) {
    return (
      <div className="grid gap-3">
        {["a", "b", "c", "d"].map((row) => (
          <Skeleton key={row} className="h-10 w-full" />
        ))}
      </div>
    );
  }
  if (invoices.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText />
          </EmptyMedia>
          <EmptyTitle>No invoices yet</EmptyTitle>
          <EmptyDescription>They show up here once you send one.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button>New invoice</Button>
        </EmptyContent>
      </Empty>
    );
  }
  return (
    <DataTable
      data={invoices}
      columns={columns}
      getRowId={({ id }) => id}
      label="Invoices"
      noun={["invoice", "invoices"]}
    />
  );
}
```

## An AI chat

The thread follows new text by itself. `ChatMarkdown` copes with half-written Markdown, so pass it
the answer as it arrives.

```tsx
"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  ChatAction,
  ChatMarkdown,
  ChatMessage,
  ChatMessageActions,
  ChatMessageContent,
  ChatThread,
} from "@/components/ui/chat-thread";
import { CopyButton } from "@/components/ui/copy-button";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@/components/ui/prompt-input";

type Message = { id: string; from: "user" | "assistant"; text: string };

export function Chat({
  messages,
  streaming,
  send,
  stop,
  retry,
}: {
  messages: Message[];
  streaming: boolean;
  send: (text: string) => void;
  stop: () => void;
  retry: () => void;
}) {
  const [text, setText] = useState("");
  return (
    <div className="flex h-dvh flex-col">
      <ChatThread busy={streaming} className="min-h-0 flex-1">
        {messages.map(({ id, from, text }, index) => {
          if (from === "user") {
            return (
              <ChatMessage key={id} from="user">
                <ChatMessageContent>{text}</ChatMessageContent>
              </ChatMessage>
            );
          }
          const writing = streaming && index === messages.length - 1;
          return (
            <ChatMessage key={id} from="assistant">
              <ChatMarkdown streaming={writing}>{text}</ChatMarkdown>
              {!writing && (
                <ChatMessageActions>
                  <CopyButton value={text} label="Copy answer" />
                  <ChatAction label="Try again" onClick={retry}>
                    <RotateCcw />
                  </ChatAction>
                </ChatMessageActions>
              )}
            </ChatMessage>
          );
        })}
      </ChatThread>
      <div className="mx-auto w-full max-w-3xl p-4">
        <PromptInput
          value={text}
          onValueChange={setText}
          onSubmit={(prompt) => {
            send(prompt);
            setText("");
          }}
          status={streaming ? "streaming" : "idle"}
          onStop={stop}
        >
          <PromptInputTextarea placeholder="Ask anything…" aria-label="Your message" />
          <PromptInputToolbar>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </div>
  );
}
```
