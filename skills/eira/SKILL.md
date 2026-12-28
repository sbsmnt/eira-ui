---
name: eira
description: Build interfaces with Eira, a motion-first React design system installed through the shadcn CLI. Use when a project has "@eira" in components.json, when its components/ui files come from Eira, or when someone asks for UI made with Eira. Covers which component to choose, the rules for colour, motion and forms, and tested recipes.
---

# Building with Eira

Eira looks like shadcn/ui and installs the same way, but it has many more components, its own
variant names and its own motion. What you remember of shadcn is close, not exact. Check names here
or in the files.

## How to work

1. **Look at the project.** `components.json` gives the import aliases and should list `@eira`
   under `registries`. If it doesn't, add
   `"@eira": "https://eira-ui.com/r/{name}.json"`. See what's already in `components/ui/`.
2. **Choose a component** with the tables below, or search
   [references/components.md](references/components.md), which says when to use each
   one and lists every part it exports. It's long, so search it for a word or a `## name` rather than
   reading it all. Before building anything by hand, check there: it probably exists.
3. **Install what's missing:** `npx shadcn@latest add @eira/data-table @eira/stat`. What they depend
   on comes along, except what only your own code imports: add `zod` for schemas and `lucide-react`
   for icons if `package.json` lacks them. Never retype a component from memory.
4. **Read the comment at the top of the installed file.** It has a working example and explains the
   behaviour. The props are documented in the same file.
5. **Build**, starting from [references/recipes.md](references/recipes.md) if one fits: app setup,
   forms, dialogs, settings, a dashboard, a list with loading and empty states, an AI chat.
6. **Check** with the list at the end.

## Which component

### Saying something

| You need to | Use | Not |
| --- | --- | --- |
| Confirm something that just happened | `toast` | `alert` |
| Keep a message on the page until it's dealt with | `alert` | `toast` |
| Tell everyone something, across the top | `announcement-banner` | `alert` |
| Explain an icon button | `tooltip` | `popover` |
| Say there's nothing here yet | `empty` | a line of grey text |
| List what happened while someone was away | `notification-center` | `toast` |

### Opening something

| You need to | Use | Not |
| --- | --- | --- |
| Do a short, focused task | `dialog` | `sheet` |
| Confirm something hard to undo | `alert-dialog`, or `hold-button` without a question | `dialog` |
| Show details or a longer form beside the page | `sheet` | `dialog` |
| Show options from the bottom of a phone | `drawer` with `side="bottom"` | `dialog` |
| Show a few controls next to a button | `popover` | `dialog` |
| List actions | `dropdown-menu` | `popover`, `select` |
| Preview what a link leads to | `hover-card` | `tooltip` |
| Find any action or page by typing | `command` | `combobox` |
| Grow a card into its details | `morphing-dialog` | `dialog` |

### Choosing and typing

| You need to | Use | Not |
| --- | --- | --- |
| Pick one of 2 to 5, all visible | `radio-group`, or `toggle` in a toolbar | `select` |
| Pick one from a short, fixed list | `select` | `combobox` |
| Pick one from a long list | `combobox` | `select` |
| Pick several | `multi-select`, or `checkbox` for a few | `select` |
| Turn something on at once | `switch` | `checkbox` |
| Agree to something before submitting | `checkbox` | `switch` |
| Enter free-form labels | `tag-input` | `multi-select` |
| Enter an amount of money | `currency-input` | `input` |
| Enter a quantity | `number-input` | `input` with `type="number"` |
| Enter a date, or a range | `date-picker` | `calendar`, `input` |
| Enter a time | `time-picker` | `input` |
| Enter a phone number, a code, or a fixed format | `phone-input`, `otp-input`, `masked-input` | `input` |
| Put an icon, unit or button in a field | `input-group` | an absolutely positioned icon |
| Rename something where it is | `inline-edit` | `dialog` |
| Write formatted text | `rich-text-editor` | `textarea` |
| Choose files | `file-upload` | `input` with `type="file"` |

### Showing data

| You need to | Use | Not |
| --- | --- | --- |
| Search, sort, select and page through records | `data-table` | `table` |
| Show a small, plain table | `table` | `data-table` |
| Edit cells, with formulas | `spreadsheet` | `data-table` |
| Show one number with its trend | `stat` | `card` with text |
| Show a trend inside a cell or a card | `sparkline` | `chart` |
| Compare values over time | `chart` | `sparkline` |
| Rank things by size | `bar-list` | `chart` |
| Split a whole into shares | `segmented-bar` | `progress` |
| Show one reading in its range | `gauge` | `progress` |
| Show rows with a picture, text and actions | `item` | `table` |
| Add, remove and reorder rows smoothly | `list` | a plain `ul` |
| Let people reorder by dragging | `sortable-list` | `list` |
| Draw thousands of rows | `virtual-list`, or `data-table` with `maxHeight` | `list` |
| Filter by several properties | `filter-bar`, or `query-builder` for nested rules | a row of `select` |

### Waiting

| You need to | Use | Not |
| --- | --- | --- |
| Hold the place of content that's loading | `skeleton` | `spinner` |
| Show that a button is working | `button` with `loading` | `spinner` inside it |
| Show how far something has got | `progress` | `spinner` |
| Wait an unknown time with nothing to outline | `spinner` | `skeleton` |

### Whole areas of an app

| You need | Use |
| --- | --- |
| App navigation | `sidebar` |
| The top of a page | `page-header` |
| Settings | `settings-layout` |
| Signing in and up | `sign-in-form` |
| An AI chat | `chat-thread`, `prompt-input`, `model-selector`, `source-cards`, `trace`, `artifact-panel` |
| Comments, people and sharing | `comment-thread`, `presence`, `share-dialog` |
| Plans and prices | `pricing-table`, `plan-limits` |
| Planning work | `kanban`, `gantt`, `event-calendar` |
| A landing page | `bento-grid`, `logo-cloud`, `testimonials`, `marquee`, `scroll-reveal`, `text-effect` |

## Rules

### Colour

- Use the theme's colours: `bg-background`, `bg-surface` for anything raised, `bg-muted`, `bg-accent`,
  `text-muted-foreground`, `border`, `bg-primary text-primary-foreground`, `bg-destructive`.
- No fixed colours such as `bg-white`, `text-gray-500` or `#3b82f6`. They break dark mode and themes.
- Eira says `surface` where shadcn says `card` or `popover`.
- There are no success or warning colours in the theme. Use what has them built in:
  `<Alert variant="success">`, `toast.success()`, `<Stat change={…}>`.
- For a set of statuses, use `Badge` by how much each needs attention: `primary` for new, `soft` for
  under way, `outline` for done, `destructive` for a problem. The word says which it is.
- For charts, use `var(--chart-1)` to `var(--chart-5)` as they are. Don't wrap them in `hsl()`.
- A chart keeps a 16:9 shape unless told otherwise. To fill its card, give `ChartContainer`
  `className="aspect-auto h-64 w-full"`.

### Motion

- Components already animate. Don't wrap them in your own `motion.div` or add `animate-in` classes.
- For your own CSS transitions: `transition-colors duration-(--duration-fast) ease-(--ease-smooth)`.
  There are `instant`, `fast`, `base` and `slow` durations, and `smooth`, `emphasized`, `spring` and
  `bounce` easings.
- For your own Motion animations, use `duration`, `ease`, `spring` and `presets` from `@/lib/motion`
  (`@eira/motion`). No made-up numbers.
- Wrap the app once in `<MotionConfig reducedMotion="user">`. The CSS durations turn off by
  themselves.
- One celebration at a time: `confetti`, `aurora-background` and `text-effect` are for rare moments.

### Names that differ from shadcn

- `Button`: `variant` is `primary` (the default), `secondary`, `outline`, `ghost`, `destructive` or
  `link`, and `size` is `sm`, `md`, `lg` or `icon`. There's **no `variant="default"` or
  `size="default"`**. A few others, such as `Toggle` and `Item`,
  do have a `default` variant.
- `Badge`: `primary`, `secondary`, `soft`, `outline` or `destructive`, in `sm` or `md`.
- `Alert`: `neutral`, `info`, `success`, `warning` or `destructive`.
- Toasts come from `@/components/ui/toast`, not `sonner`.
- `ToggleGroup` is in `toggle`. One-time codes are `otp-input`.
- The content of a `Sheet` goes in `SheetBody`, and of a `Drawer` in `DrawerBody`, between the header
  and the footer.
- `DataTable` is a finished component that takes `data` and `columns`. It doesn't use TanStack Table.

### Forms

- Put every control in a `Field` with a `FieldLabel`. It connects the id, description, error,
  `required` and `disabled` for you, so don't pass `htmlFor`, `id` or `aria-*` yourself.
- With a schema, use `form`: `useForm`, `Form`, `FormField` and `FormSubmit`. It works with Zod,
  Valibot or any Standard Schema library. Don't add react-hook-form.
- Only text fields take `{...field}`. The others need `value` and `onValueChange`; see "A form with
  other controls" in the recipes.
- A short form, up to about six fields, goes in a `dialog`. Use a `sheet` if it's longer, or if people
  need to see the page while they fill it in.
- Say what's wrong and how to fix it: "Enter an email like ana@example.com", not "Invalid input".

### Icons

- Icons from `lucide-react` move by themselves when their button, link or menu item is hovered. Don't
  add hover animations.
- For icons with moving parts, install `@eira/icon-<lucide-name>`, such as `@eira/icon-bell`, and
  import it from `@/components/ui/icons/bell`.
- Don't size icons inside a `Button`; the button does that.
- An icon on its own in a button needs an `aria-label`, and usually a `Tooltip`.

### Accessibility

- `DialogContent`, `SheetContent` and `DrawerContent` always need their title. Hide it with
  `className="sr-only"` if you must.
- A dialog or sheet opened without its trigger, such as from a table row, doesn't know where to put
  focus when it closes. Put it back in `onCloseAutoFocus`, as in the recipe.
- For a link that looks like a button, use `<Button asChild><a href="…">…</a></Button>`.
  `loading` doesn't work together with `asChild`.
- Keep anything people need to act on out of tooltips.

### Server rendering

- Nearly every component is a client component. In Next.js, render them from server components
  freely, but functions such as `onClick`, `columns` or `render` need a `"use client"` file.
- Give dates and numbers a fixed locale, or the server's text won't match the browser's. Pass the same
  `locale` to `Stat`, which otherwise uses the computer's, and to `DatePicker`, `DateRangePicker` and
  `CurrencyInput`, which otherwise use `en-US`.

## Changing a component

The files in `components/ui/` belong to the project, so they can be edited. First try, in order:
its props, then `className`, then the theme's variables. Edit the file only if none of those will
do, and say so, since installing it again would overwrite the change.

## Before you finish

- [ ] Every import exists in `components/ui/`, and the types check.
- [ ] No `variant="default"` on a `Button` or a `Badge`, and nothing from `sonner`.
- [ ] No fixed colours, and no made-up durations.
- [ ] `<Toaster />` is there once if `toast()` is used, and `MotionConfig` wraps the app.
- [ ] Every field has a label, every icon button has a name, every dialog has a title.
- [ ] Loading, empty and error states are there, not just the full one.
- [ ] It works in dark mode, at phone width and with the keyboard. The columns that matter in a table
      fit on a phone without scrolling sideways.
