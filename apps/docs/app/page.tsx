import Link from "next/link";
import { AccordionShowcase } from "~/app/_components/accordion-showcase";
import { AlertDialogShowcase } from "~/app/_components/alert-dialog-showcase";
import { AlertShowcase } from "~/app/_components/alert-showcase";
import { AspectRatioShowcase } from "~/app/_components/aspect-ratio-showcase";
import { AvatarShowcase } from "~/app/_components/avatar-showcase";
import { BadgeShowcase } from "~/app/_components/badge-showcase";
import { BreadcrumbShowcase } from "~/app/_components/breadcrumb-showcase";
import { BubbleShowcase } from "~/app/_components/bubble-showcase";
import { ButtonGroupShowcase } from "~/app/_components/button-group-showcase";
import { ButtonShowcase } from "~/app/_components/button-showcase";
import { CalendarShowcase } from "~/app/_components/calendar-showcase";
import { CardShowcase } from "~/app/_components/card-showcase";
import { CarouselShowcase } from "~/app/_components/carousel-showcase";
import { ChartShowcase } from "~/app/_components/chart-showcase";
import { CheckboxShowcase } from "~/app/_components/checkbox-showcase";
import { CodeBlockShowcase } from "~/app/_components/code-block-showcase";
import { CollapsibleShowcase } from "~/app/_components/collapsible-showcase";
import { ColorPickerShowcase } from "~/app/_components/color-picker-showcase";
import { ComboboxShowcase } from "~/app/_components/combobox-showcase";
import { CommandShowcase } from "~/app/_components/command-showcase";
import { CompareShowcase } from "~/app/_components/compare-showcase";
import { ConfettiShowcase } from "~/app/_components/confetti-showcase";
import { ContextMenuShowcase } from "~/app/_components/context-menu-showcase";
import { DataTableShowcase } from "~/app/_components/data-table-showcase";
import { DatePickerShowcase } from "~/app/_components/date-picker-showcase";
import { DialogShowcase } from "~/app/_components/dialog-showcase";
import { DockShowcase } from "~/app/_components/dock-showcase";
import { DocsMobileNav, DocsSidebar } from "~/app/_components/docs-sidebar";
import { DrawerShowcase } from "~/app/_components/drawer-showcase";
import { DropdownMenuShowcase } from "~/app/_components/dropdown-menu-showcase";
import { EmptyShowcase } from "~/app/_components/empty-showcase";
import { FileUploadShowcase } from "~/app/_components/file-upload-showcase";
import { FormShowcase } from "~/app/_components/form-showcase";
import { GaugeShowcase } from "~/app/_components/gauge-showcase";
import { HoldButtonShowcase } from "~/app/_components/hold-button-showcase";
import { HoverCardShowcase } from "~/app/_components/hover-card-showcase";
import { IconsShowcase } from "~/app/_components/icons-showcase";
import { InlineEditShowcase } from "~/app/_components/inline-edit-showcase";
import { InputGroupShowcase } from "~/app/_components/input-group-showcase";
import { InputShowcase } from "~/app/_components/input-showcase";
import { InstallCommand } from "~/app/_components/install-command";
import { ItemShowcase } from "~/app/_components/item-showcase";
import { KanbanShowcase } from "~/app/_components/kanban-showcase";
import { KbdShowcase } from "~/app/_components/kbd-showcase";
import { LabelShowcase } from "~/app/_components/label-showcase";
import { LightboxShowcase } from "~/app/_components/lightbox-showcase";
import { ListShowcase } from "~/app/_components/list-showcase";
import { MarqueeShowcase } from "~/app/_components/marquee-showcase";
import { MentionInputShowcase } from "~/app/_components/mention-input-showcase";
import { MenubarShowcase } from "~/app/_components/menubar-showcase";
import { NavigationMenuShowcase } from "~/app/_components/navigation-menu-showcase";
import { NumberInputShowcase } from "~/app/_components/number-input-showcase";
import { NumberTickerShowcase } from "~/app/_components/number-ticker-showcase";
import { OTPInputShowcase } from "~/app/_components/otp-input-showcase";
import { PaginationShowcase } from "~/app/_components/pagination-showcase";
import { PasswordStrengthShowcase } from "~/app/_components/password-strength-showcase";
import { PopoverShowcase } from "~/app/_components/popover-showcase";
import { ProgressShowcase } from "~/app/_components/progress-showcase";
import { PromptInputShowcase } from "~/app/_components/prompt-input-showcase";
import { RadioGroupShowcase } from "~/app/_components/radio-group-showcase";
import { RatingShowcase } from "~/app/_components/rating-showcase";
import { ResizableShowcase } from "~/app/_components/resizable-showcase";
import { ScrollAreaShowcase } from "~/app/_components/scroll-area-showcase";
import { SelectShowcase } from "~/app/_components/select-showcase";
import { SeparatorShowcase } from "~/app/_components/separator-showcase";
import { SheetShowcase } from "~/app/_components/sheet-showcase";
import { SidebarShowcase } from "~/app/_components/sidebar-showcase";
import { SignaturePadShowcase } from "~/app/_components/signature-pad-showcase";
import { SiteHeader } from "~/app/_components/site-header";
import { SkeletonShowcase } from "~/app/_components/skeleton-showcase";
import { SliderShowcase } from "~/app/_components/slider-showcase";
import { SortableListShowcase } from "~/app/_components/sortable-list-showcase";
import { SpinnerShowcase } from "~/app/_components/spinner-showcase";
import { StatShowcase } from "~/app/_components/stat-showcase";
import { StepperShowcase } from "~/app/_components/stepper-showcase";
import { SwitchShowcase } from "~/app/_components/switch-showcase";
import { TableShowcase } from "~/app/_components/table-showcase";
import { TabsShowcase } from "~/app/_components/tabs-showcase";
import { TagInputShowcase } from "~/app/_components/tag-input-showcase";
import { TextEffectShowcase } from "~/app/_components/text-effect-showcase";
import { TextareaShowcase } from "~/app/_components/textarea-showcase";
import { TimePickerShowcase } from "~/app/_components/time-picker-showcase";
import { TimelineShowcase } from "~/app/_components/timeline-showcase";
import { ToastShowcase } from "~/app/_components/toast-showcase";
import { ToggleShowcase } from "~/app/_components/toggle-showcase";
import { TooltipShowcase } from "~/app/_components/tooltip-showcase";
import { TourShowcase } from "~/app/_components/tour-showcase";
import { TraceShowcase } from "~/app/_components/trace-showcase";
import { TreeViewShowcase } from "~/app/_components/tree-view-showcase";
import registry from "../../../registry.json";

function Code({ children }: { children: string }) {
  return (
    <pre className="mt-2 overflow-x-auto rounded-lg border bg-muted px-4 py-3 font-mono text-sm text-foreground">
      <code>{children}</code>
    </pre>
  );
}

// Counted from the registry, so the introduction stays right as components are added.
// The animated-icon core is support code for the icons, not a component of its own.
const uiItems = registry.items.filter((item) => item.type === "registry:ui");
const iconCount = uiItems.filter((item) => item.name.startsWith("icon-")).length;
const componentCount = uiItems.length - iconCount - 1;

function DocSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  // Every section but the guides is a registry item with the same name.
  const installable = id !== "install" && id !== "icons";
  return (
    <section id={id} className="scroll-mt-32 lg:scroll-mt-20 pt-16 first:pt-0">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      {description && <p className="mt-2 max-w-3xl text-muted-foreground">{description}</p>}
      {installable && (
        <div className="mt-4">
          <InstallCommand name={id} />
          <p className="mt-2 text-xs text-muted-foreground">
            Needs the <code>@eira</code> registry set up first; see{" "}
            <a href="#install" className="underline underline-offset-2 hover:text-foreground">
              Install
            </a>
            .
          </p>
        </div>
      )}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-dvh">
      <SiteHeader wide />

      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-6 lg:grid-cols-[auto_minmax(0,1fr)] xl:gap-14">
        <DocsSidebar />

        <main className="min-w-0 py-12 lg:py-16">
          <DocsMobileNav />

          <section id="introduction" className="scroll-mt-32 lg:scroll-mt-20">
            <p className="text-sm font-medium text-primary">Design system · v0</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              Components that feel alive.
            </h1>
            <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
              Eira is a motion-first React design system of {componentCount} components and{" "}
              {iconCount} animated icons. Every component shares one set of colour and motion
              tokens, respects reduced-motion settings, and installs into your app with the shadcn
              CLI.
            </p>
            <p className="mt-4 text-sm">
              <Link
                href="/themes"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Try the theme playground →
              </Link>
            </p>
          </section>

          <DocSection id="install" title="Install">
            <ol className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6 text-sm">
              <li>
                <p className="text-muted-foreground">
                  1. In an app set up with the shadcn CLI, register the <code>@eira</code> namespace
                  in <code>components.json</code>:
                </p>
                <Code>{`"registries": {\n  "@eira": "https://<docs-url>/r/{name}.json"\n}`}</Code>
              </li>
              <li>
                <p className="text-muted-foreground">
                  2. Apply the Eira theme. This replaces the app's colour palette and adds the
                  radius and motion tokens:
                </p>
                <Code>pnpm dlx shadcn@latest add @eira/theme</Code>
              </li>
              <li>
                <p className="text-muted-foreground">
                  3. Add components. Skip step 2 and they take on your app's own colours instead.
                </p>
                <Code>
                  pnpm dlx shadcn@latest add @eira/button @eira/input @eira/checkbox @eira/icon-bell
                </Code>
              </li>
            </ol>
          </DocSection>

          <DocSection
            id="accordion"
            title="Accordion"
            description="Sections that open and close in place, for FAQs, settings and long details."
          >
            <AccordionShowcase />
          </DocSection>

          <DocSection
            id="alert"
            title="Alert"
            description="Messages that stay on the page until they're dealt with. For brief confirmations, use a toast."
          >
            <AlertShowcase />
          </DocSection>

          <DocSection
            id="alert-dialog"
            title="Alert dialog"
            description="Asks for confirmation before something that can't easily be undone."
          >
            <AlertDialogShowcase />
          </DocSection>

          <DocSection
            id="aspect-ratio"
            title="Aspect ratio"
            description="Keeps media at a fixed shape as the width changes."
          >
            <AspectRatioShowcase />
          </DocSection>

          <DocSection
            id="avatar"
            title="Avatar"
            description="A person's picture, with their initials while it loads or when there isn't one."
          >
            <AvatarShowcase />
          </DocSection>

          <DocSection
            id="badge"
            title="Badge"
            description="Short labels for status, categories and counts."
          >
            <BadgeShowcase />
          </DocSection>

          <DocSection
            id="breadcrumb"
            title="Breadcrumb"
            description="The path from the top of a site to the current page, so people know where they are and can step back up."
          >
            <BreadcrumbShowcase />
          </DocSection>

          <DocSection
            id="bubble"
            title="Bubble"
            description="Chat messages grouped by sender, with a typing indicator and replies that stream in."
          >
            <BubbleShowcase />
          </DocSection>

          <DocSection id="button" title="Button">
            <ButtonShowcase />
          </DocSection>

          <DocSection
            id="button-group"
            title="Button group"
            description="Joins related buttons into one control, like a split button or a toolbar segment."
          >
            <ButtonGroupShowcase />
          </DocSection>

          <DocSection
            id="calendar"
            title="Calendar"
            description="A month grid for picking a day or a range, in any language, with no date library."
          >
            <CalendarShowcase />
          </DocSection>

          <DocSection
            id="card"
            title="Card"
            description="A surface that groups related content, with slots for a header, an action, content and a footer."
          >
            <CardShowcase />
          </DocSection>

          <DocSection
            id="carousel"
            title="Carousel"
            description="A row of slides you swipe, drag or step through."
          >
            <CarouselShowcase />
          </DocSection>

          <DocSection
            id="chart"
            title="Chart"
            description="Bar, area, line and donut charts on Recharts, coloured by the theme's chart tokens."
          >
            <ChartShowcase />
          </DocSection>

          <DocSection
            id="checkbox"
            title="Checkbox"
            description="For choosing any number of options, or agreeing to something before submitting."
          >
            <CheckboxShowcase />
          </DocSection>

          <DocSection
            id="code-block"
            title="Code block"
            description="Highlighted code with a copy button, line numbers, marked lines and folding."
          >
            <CodeBlockShowcase />
          </DocSection>

          <DocSection
            id="collapsible"
            title="Collapsible"
            description="Shows and hides one section in place, such as a longer list or advanced settings."
          >
            <CollapsibleShowcase />
          </DocSection>

          <DocSection
            id="color-picker"
            title="Color picker"
            description="Pick a colour by eye, by hex or from swatches, with optional opacity and an eyedropper."
          >
            <ColorPickerShowcase />
          </DocSection>

          <DocSection
            id="combobox"
            title="Combobox"
            description="A select you can type into, for lists too long to scroll through. Built on Popover."
          >
            <ComboboxShowcase />
          </DocSection>

          <DocSection
            id="command"
            title="Command"
            description="A searchable list of commands, inline or as a ⌘K palette. Good for jumping around an app and for actions that are hard to find."
          >
            <CommandShowcase />
          </DocSection>

          <DocSection
            id="compare"
            title="Compare"
            description="Two versions of one thing with a handle that wipes between them, for edits, redesigns and before-and-afters."
          >
            <CompareShowcase />
          </DocSection>

          <DocSection
            id="confetti"
            title="Confetti"
            description="A burst of confetti for a moment worth celebrating, like finishing setup."
          >
            <ConfettiShowcase />
          </DocSection>

          <DocSection
            id="context-menu"
            title="Context menu"
            description="The same menu, opened at the pointer with a right-click or a long press. Use it for shortcuts to actions that also live somewhere visible."
          >
            <ContextMenuShowcase />
          </DocSection>

          <DocSection
            id="data-table"
            title="Data table"
            description="Records to search, sort, filter, select and page through."
          >
            <DataTableShowcase />
          </DocSection>

          <DocSection
            id="date-picker"
            title="Date picker"
            description="A field that opens a calendar to pick a date or a range of dates."
          >
            <DatePickerShowcase />
          </DocSection>

          <DocSection
            id="dialog"
            title="Dialog"
            description="A modal window for a focused task or a decision. The rest of the page waits until it closes."
          >
            <DialogShowcase />
          </DocSection>

          <DocSection
            id="dock"
            title="Dock"
            description="A bar of app or tool icons that swell as the pointer passes over them."
          >
            <DockShowcase />
          </DocSection>

          <DocSection
            id="drawer"
            title="Drawer"
            description="A panel that slides in from an edge of the screen and closes with a drag, like a native sheet."
          >
            <DrawerShowcase />
          </DocSection>

          <DocSection
            id="dropdown-menu"
            title="Dropdown menu"
            description="A menu of actions or options that opens from a button, with groups, shortcuts, submenus, checkboxes and radios."
          >
            <DropdownMenuShowcase />
          </DocSection>

          <DocSection
            id="empty"
            title="Empty"
            description="What to show when there's nothing there yet."
          >
            <EmptyShowcase />
          </DocSection>

          <DocSection
            id="file-upload"
            title="File upload"
            description="Drop files on a zone or browse for them, with type and size limits and a list that can show upload progress."
          >
            <FileUploadShowcase />
          </DocSection>

          <DocSection
            id="form"
            title="Form"
            description="Forms checked against a schema from Zod, Valibot or any Standard Schema library. No form library needed."
          >
            <FormShowcase />
          </DocSection>

          <DocSection
            id="gauge"
            title="Gauge"
            description="A half-circle meter for a single reading against its range, like load or a score."
          >
            <GaugeShowcase />
          </DocSection>

          <DocSection
            id="hold-button"
            title="Hold button"
            description="A button you press and hold to confirm, for actions that are hard to undo."
          >
            <HoldButtonShowcase />
          </DocSection>

          <DocSection
            id="hover-card"
            title="Hover card"
            description="A preview that opens while the pointer rests on a link, such as a profile behind an @mention."
          >
            <HoverCardShowcase />
          </DocSection>

          <DocSection
            id="inline-edit"
            title="Inline edit"
            description="Text people can rename where it sits: click it, type, press Enter."
          >
            <InlineEditShowcase />
          </DocSection>

          <DocSection
            id="input"
            title="Input & Field"
            description={
              <>
                <code>@eira/input</code> installs Field with it.
              </>
            }
          >
            <InputShowcase />
          </DocSection>

          <DocSection
            id="input-group"
            title="Input group"
            description="A text field with prefixes, units, icons, buttons or a toolbar attached."
          >
            <InputGroupShowcase />
          </DocSection>

          <DocSection
            id="item"
            title="Item"
            description="A row of media, text and actions, the building block of settings and file lists."
          >
            <ItemShowcase />
          </DocSection>

          <DocSection
            id="kanban"
            title="Kanban"
            description="A board of columns whose cards people drag along, from to do to done."
          >
            <KanbanShowcase />
          </DocSection>

          <DocSection
            id="kbd"
            title="Kbd"
            description="Keyboard keys and shortcuts for menus, tooltips and help text."
          >
            <KbdShowcase />
          </DocSection>

          <DocSection
            id="label"
            title="Label"
            description="For a checkbox, switch or radio with its text beside it. Inside a Field, FieldLabel does the same job."
          >
            <LabelShowcase />
          </DocSection>

          <DocSection
            id="lightbox"
            title="Lightbox"
            description="A grid of thumbnails that open into a full-screen viewer to browse through."
          >
            <LightboxShowcase />
          </DocSection>

          <DocSection
            id="list"
            title="List"
            description="Lists whose items animate in, out and into new positions, so changes are easy to follow."
          >
            <ListShowcase />
          </DocSection>

          <DocSection
            id="marquee"
            title="Marquee"
            description="Content that scrolls past on a loop, such as logos, quotes or a live feed, and slows to a stop when you reach for it."
          >
            <MarqueeShowcase />
          </DocSection>

          <DocSection
            id="mention-input"
            title="Mention input"
            description="A text field for comments and messages that suggests people after @ and tags after #."
          >
            <MentionInputShowcase />
          </DocSection>

          <DocSection
            id="menubar"
            title="Menubar"
            description="A bar of menus, like an app's File, Edit and View."
          >
            <MenubarShowcase />
          </DocSection>

          <DocSection
            id="navigation-menu"
            title="Navigation menu"
            description="A site's top navigation, with panels of links that open on hover."
          >
            <NavigationMenuShowcase />
          </DocSection>

          <DocSection
            id="number-input"
            title="Number input"
            description="For quantities, prices and measurements. Shows the number formatted for the locale, and plain digits while you edit."
          >
            <NumberInputShowcase />
          </DocSection>

          <DocSection
            id="number-ticker"
            title="Number ticker"
            description="A number whose digits roll to each new value, in any format or locale."
          >
            <NumberTickerShowcase />
          </DocSection>

          <DocSection
            id="otp-input"
            title="OTP input"
            description="One-time codes and PINs, one character per box, with paste and SMS autofill."
          >
            <OTPInputShowcase />
          </DocSection>

          <DocSection
            id="pagination"
            title="Pagination"
            description="Moves between pages of a long list, with the current page marked."
          >
            <PaginationShowcase />
          </DocSection>

          <DocSection
            id="password-strength"
            title="Password strength"
            description="A password field with a meter and a checklist, so people can see how strong a password is as they type it."
          >
            <PasswordStrengthShowcase />
          </DocSection>

          <DocSection
            id="popover"
            title="Popover"
            description="A floating panel for small, related controls, anchored to the button that opens it."
          >
            <PopoverShowcase />
          </DocSection>

          <DocSection
            id="progress"
            title="Progress"
            description="How far a task has got, as a bar or a ring. For content that's loading, use Skeleton."
          >
            <ProgressShowcase />
          </DocSection>

          <DocSection
            id="prompt-input"
            title="Prompt input"
            description="The message box of an AI chat, with attachments and a send button that becomes stop."
          >
            <PromptInputShowcase />
          </DocSection>

          <DocSection
            id="radio-group"
            title="Radio group"
            description="For choosing exactly one of a few options that should all stay visible."
          >
            <RadioGroupShowcase />
          </DocSection>

          <DocSection
            id="rating"
            title="Rating"
            description="Stars to give a score, or to show one. Halves, any icon, and a read-only display."
          >
            <RatingShowcase />
          </DocSection>

          <DocSection
            id="resizable"
            title="Resizable"
            description="Panels with handles between them that you drag to resize."
          >
            <ResizableShowcase />
          </DocSection>

          <DocSection
            id="scroll-area"
            title="Scroll area"
            description="A scrolling box with slim scrollbars that look the same everywhere, and soft fades at the edges."
          >
            <ScrollAreaShowcase />
          </DocSection>

          <DocSection
            id="select"
            title="Select"
            description="For choosing one option from a short, fixed list. For long lists that people search, use Combobox."
          >
            <SelectShowcase />
          </DocSection>

          <DocSection
            id="separator"
            title="Separator"
            description="A thin line between groups of content, across or down, with an optional label."
          >
            <SeparatorShowcase />
          </DocSection>

          <DocSection
            id="sheet"
            title="Sheet"
            description="A side panel for settings, details or navigation."
          >
            <SheetShowcase />
          </DocSection>

          <DocSection
            id="sidebar"
            title="Sidebar"
            description="Navigation with groups, collapsible sections, badges and sub-menus. The highlight slides to the active item with a spring."
          >
            <SidebarShowcase />
          </DocSection>

          <DocSection
            id="signature-pad"
            title="Signature pad"
            description="Sign by drawing or by typing a name, for forms and agreements."
          >
            <SignaturePadShowcase />
          </DocSection>

          <DocSection
            id="skeleton"
            title="Skeleton"
            description="Placeholders shaped like the content that's loading, so the page doesn't jump when it arrives."
          >
            <SkeletonShowcase />
          </DocSection>

          <DocSection
            id="slider"
            title="Slider"
            description="For picking a value, or a range, where the rough position matters more than the exact number."
          >
            <SliderShowcase />
          </DocSection>

          <DocSection
            id="sortable-list"
            title="Sortable list"
            description="A list people put in their own order, by dragging or from the keyboard."
          >
            <SortableListShowcase />
          </DocSection>

          <DocSection
            id="spinner"
            title="Spinner"
            description="Shows that something is loading when you can't say how long it will take."
          >
            <SpinnerShowcase />
          </DocSection>

          <DocSection
            id="stat"
            title="Stat"
            description="A dashboard number with its trend and a sparkline."
          >
            <StatShowcase />
          </DocSection>

          <DocSection
            id="stepper"
            title="Stepper"
            description="Progress through a wizard or checkout, one numbered step at a time."
          >
            <StepperShowcase />
          </DocSection>

          <DocSection
            id="switch"
            title="Switch"
            description="For settings that apply as soon as they change, with no save button."
          >
            <SwitchShowcase />
          </DocSection>

          <DocSection
            id="table"
            title="Table"
            description="Rows of data with sortable columns and row selection."
          >
            <TableShowcase />
          </DocSection>

          <DocSection
            id="tabs"
            title="Tabs"
            description="Switch between views that share one place on the page."
          >
            <TabsShowcase />
          </DocSection>

          <DocSection
            id="tag-input"
            title="Tag input"
            description="Turns what you type or paste into tags, for topics, labels or recipients."
          >
            <TagInputShowcase />
          </DocSection>

          <DocSection
            id="text-effect"
            title="Text effect"
            description="Headings and lines that animate in: rising, typing or scrambling."
          >
            <TextEffectShowcase />
          </DocSection>

          <DocSection
            id="textarea"
            title="Textarea"
            description="Multi-line text that can grow as you type. Like Input, it joins a Field and shakes when it turns invalid."
          >
            <TextareaShowcase />
          </DocSection>

          <DocSection
            id="time-picker"
            title="Time picker"
            description="A time of day, typed part by part or picked from a list."
          >
            <TimePickerShowcase />
          </DocSection>

          <DocSection
            id="timeline"
            title="Timeline"
            description="Events in order: an activity feed, an order&apos;s journey, a release pipeline."
          >
            <TimelineShowcase />
          </DocSection>

          <DocSection
            id="toast"
            title="Toast"
            description={
              <>
                Short messages about something that just happened. Add{" "}
                <code>&lt;Toaster /&gt;</code> once near the root of the app, then call{" "}
                <code>toast()</code> from anywhere.
              </>
            }
          >
            <ToastShowcase />
          </DocSection>

          <DocSection
            id="toggle"
            title="Toggle"
            description="Buttons that stay pressed, alone or in groups where one or several can be on."
          >
            <ToggleShowcase />
          </DocSection>

          <DocSection
            id="tooltip"
            title="Tooltip"
            description="Short labels on hover or keyboard focus, mostly for icon buttons. Keep anything someone needs to act on out of them."
          >
            <TooltipShowcase />
          </DocSection>

          <DocSection
            id="tour"
            title="Tour"
            description="A guided walk through a page, one spotlighted element at a time, for onboarding and new features."
          >
            <TourShowcase />
          </DocSection>

          <DocSection
            id="trace"
            title="Trace"
            description="What an AI agent did on the way to its answer, step by step, as it happens."
          >
            <TraceShowcase />
          </DocSection>

          <DocSection
            id="tree-view"
            title="Tree view"
            description="Nested items that open in place: files, categories, permissions. Full keyboard support and optional checkboxes."
          >
            <TreeViewShowcase />
          </DocSection>

          <DocSection
            id="icons"
            title="Animated icons"
            description="Lucide icons rebuilt with Motion, so their parts move: a bell that swings, a bin whose lid lifts, a check that draws itself. Install them one by one; each needs the small animated-icon core, which comes with it."
          >
            <IconsShowcase />
          </DocSection>
        </main>
      </div>
    </div>
  );
}
