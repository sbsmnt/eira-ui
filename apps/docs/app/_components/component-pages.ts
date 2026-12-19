/**
 * Every component's docs page: its slug (which is also its registry name), title, one-line
 * description, and the showcase file whose demos it shows. In A–Z order, which is also the
 * order of the previous and next links. Backticks in a description show as code.
 */
export type ComponentPage = {
  slug: string;
  title: string;
  description: string;
  /** The showcase's file in app/_components, read at build time for each demo's code. */
  showcase: string;
  /** Marked "New" on the home page. Clear it once the next batch lands. */
  isNew?: boolean;
  /** Shown under Dependencies, for what the library list can't say. Backticks show as code. */
  dependencyNote?: string;
};

export const componentPages: ComponentPage[] = [
  {
    slug: "accordion",
    title: "Accordion",
    description: "Sections that open and close in place, for FAQs, settings and long details.",
    showcase: "accordion-showcase.tsx",
  },
  {
    slug: "address-autocomplete",
    title: "Address autocomplete",
    description:
      "A field that suggests addresses as you type, from any address service you plug in.",
    showcase: "address-autocomplete-showcase.tsx",
  },
  {
    slug: "alert",
    title: "Alert",
    description:
      "Messages that stay on the page until they're dealt with. For brief confirmations, use a toast.",
    showcase: "alert-showcase.tsx",
  },
  {
    slug: "alert-dialog",
    title: "Alert dialog",
    description: "Asks for confirmation before something that can't easily be undone.",
    showcase: "alert-dialog-showcase.tsx",
  },
  {
    slug: "announcement-banner",
    title: "Announcement banner",
    description:
      "News across the top of the page, with several messages, a countdown and a close button that remembers.",
    showcase: "announcement-banner-showcase.tsx",
  },
  {
    slug: "artifact-panel",
    title: "Artifact panel",
    description:
      "A place beside the chat for the pages, documents and code an AI makes, with every version kept.",
    showcase: "artifact-panel-showcase.tsx",
  },
  {
    slug: "aspect-ratio",
    title: "Aspect ratio",
    description: "Keeps media at a fixed shape as the width changes.",
    showcase: "aspect-ratio-showcase.tsx",
  },
  {
    slug: "audio-player",
    title: "Audio player",
    description:
      "Plays music, podcasts and voice messages, with the waveform as the bar you seek with.",
    showcase: "audio-player-showcase.tsx",
  },
  {
    slug: "aurora-background",
    title: "Aurora background",
    description: "Soft light that drifts slowly behind a hero or a section.",
    showcase: "aurora-background-showcase.tsx",
  },
  {
    slug: "avatar",
    title: "Avatar",
    description: "A person's picture, with their initials while it loads or when there isn't one.",
    showcase: "avatar-showcase.tsx",
  },
  {
    slug: "badge",
    title: "Badge",
    description: "Short labels for status, categories and counts.",
    showcase: "badge-showcase.tsx",
  },
  {
    slug: "bar-list",
    title: "Bar list",
    description:
      "A ranked list of labelled bars for top products, sizes or sources, drawn to scale and re-sorting smoothly.",
    showcase: "bar-list-showcase.tsx",
  },
  {
    slug: "bento-grid",
    title: "Bento grid",
    description: "Cards of different sizes that fit together, to show what something can do.",
    showcase: "bento-grid-showcase.tsx",
  },
  {
    slug: "breadcrumb",
    title: "Breadcrumb",
    description:
      "The path from the top of a site to the current page, so people know where they are and can step back up.",
    showcase: "breadcrumb-showcase.tsx",
  },
  {
    slug: "bubble",
    title: "Bubble",
    description:
      "Chat messages grouped by sender, with a typing indicator and replies that stream in.",
    showcase: "bubble-showcase.tsx",
  },
  {
    slug: "button",
    title: "Button",
    description: "Actions people can take, from saving a form to deleting a project.",
    showcase: "button-showcase.tsx",
  },
  {
    slug: "button-group",
    title: "Button group",
    description:
      "Joins related buttons into one control, like a split button or a toolbar segment.",
    showcase: "button-group-showcase.tsx",
  },
  {
    slug: "calendar",
    title: "Calendar",
    description:
      "A month grid for picking a day or a range, in any language, with no date library.",
    showcase: "calendar-showcase.tsx",
  },
  {
    slug: "card",
    title: "Card",
    description:
      "A surface that groups related content, with slots for a header, an action, content and a footer.",
    showcase: "card-showcase.tsx",
  },
  {
    slug: "carousel",
    title: "Carousel",
    description: "A row of slides you swipe, drag or step through.",
    showcase: "carousel-showcase.tsx",
  },
  {
    slug: "cart-drawer",
    title: "Cart drawer",
    description: "A shopping cart in a side panel, with quantities, undo and a total that rolls.",
    showcase: "cart-drawer-showcase.tsx",
  },
  {
    slug: "chart",
    title: "Chart",
    description:
      "Bar, area, line and donut charts on Recharts, coloured by the theme's chart tokens.",
    showcase: "chart-showcase.tsx",
  },
  {
    slug: "chat-thread",
    title: "Chat thread",
    description:
      "An AI conversation that follows the newest message, with Markdown answers streaming in word by word, citations and source cards, and copy, retry and edit.",
    showcase: "chat-thread-showcase.tsx",
  },
  {
    slug: "checkbox",
    title: "Checkbox",
    description: "For choosing any number of options, or agreeing to something before submitting.",
    showcase: "checkbox-showcase.tsx",
  },
  {
    slug: "code-block",
    title: "Code block",
    description: "Highlighted code with a copy button, line numbers, marked lines and folding.",
    showcase: "code-block-showcase.tsx",
  },
  {
    slug: "collapsible",
    title: "Collapsible",
    description:
      "Shows and hides one section in place, such as a longer list or advanced settings.",
    showcase: "collapsible-showcase.tsx",
  },
  {
    slug: "color-picker",
    title: "Color picker",
    description:
      "Pick a colour by eye, by hex or from swatches, with optional opacity and an eyedropper.",
    showcase: "color-picker-showcase.tsx",
  },
  {
    slug: "combobox",
    title: "Combobox",
    description:
      "A select you can type into, for lists too long to scroll through. Built on Popover.",
    showcase: "combobox-showcase.tsx",
  },
  {
    slug: "command",
    title: "Command",
    description:
      "A searchable list of commands, inline or as a ⌘K palette. Good for jumping around an app and for actions that are hard to find.",
    showcase: "command-showcase.tsx",
  },
  {
    slug: "comment-thread",
    title: "Comment thread",
    description:
      "A conversation about one thing, with replies, mentions and reactions, that can be settled or pinned to a place.",
    showcase: "comment-thread-showcase.tsx",
  },
  {
    slug: "compare",
    title: "Compare",
    description:
      "Two versions of one thing with a handle that wipes between them, for edits, redesigns and before-and-afters.",
    showcase: "compare-showcase.tsx",
  },
  {
    slug: "confetti",
    title: "Confetti",
    description: "A burst of confetti for a moment worth celebrating, like finishing setup.",
    showcase: "confetti-showcase.tsx",
  },
  {
    slug: "context-menu",
    title: "Context menu",
    description:
      "The same menu, opened at the pointer with a right-click or a long press. Use it for shortcuts to actions that also live somewhere visible.",
    showcase: "context-menu-showcase.tsx",
  },
  {
    slug: "cookie-consent",
    title: "Cookie consent",
    description:
      "Asks which cookies someone agrees to, remembers it, and holds back what needs them.",
    showcase: "cookie-consent-showcase.tsx",
  },
  {
    slug: "copy-button",
    title: "Copy button",
    description:
      "A button that copies text, its icon turning into a check, with a Copied bubble or rolling label, and a shake if copying fails.",
    showcase: "copy-button-showcase.tsx",
  },
  {
    slug: "countdown",
    title: "Countdown",
    description:
      "Counts down to a launch or an offer's end, with flip cards, rolling digits, rings or text.",
    showcase: "countdown-showcase.tsx",
  },
  {
    slug: "currency-input",
    title: "Currency input",
    description:
      "A field for money that groups the thousands as you type and puts the symbol in the right place.",
    showcase: "currency-input-showcase.tsx",
  },
  {
    slug: "data-table",
    title: "Data table",
    description: "Records to search, sort, filter, select and page through.",
    showcase: "data-table-showcase.tsx",
  },
  {
    slug: "date-picker",
    title: "Date picker",
    description:
      "A field that opens a calendar to pick a date or a range of dates, with presets if you like.",
    showcase: "date-picker-showcase.tsx",
  },
  {
    slug: "dialog",
    title: "Dialog",
    description:
      "A modal window for a focused task or a decision. The rest of the page waits until it closes.",
    showcase: "dialog-showcase.tsx",
  },
  {
    slug: "diff-viewer",
    title: "Diff viewer",
    description: "What changed between two versions of a text, in one column or side by side.",
    showcase: "diff-viewer-showcase.tsx",
  },
  {
    slug: "dock",
    title: "Dock",
    description: "A bar of app or tool icons that swell as the pointer passes over them.",
    showcase: "dock-showcase.tsx",
  },
  {
    slug: "drawer",
    title: "Drawer",
    description:
      "A panel that slides in from an edge of the screen and closes with a drag, like a native sheet.",
    showcase: "drawer-showcase.tsx",
  },
  {
    slug: "dropdown-menu",
    title: "Dropdown menu",
    description:
      "A menu of actions or options that opens from a button, with groups, shortcuts, submenus, checkboxes and radios.",
    showcase: "dropdown-menu-showcase.tsx",
  },
  {
    slug: "emoji-picker",
    title: "Emoji picker",
    description:
      "Every emoji, searchable and by category, with recent picks and skin tones, for message boxes, statuses and the rich text editor.",
    showcase: "emoji-picker-showcase.tsx",
  },
  {
    slug: "empty",
    title: "Empty",
    description: "What to show when there's nothing there yet.",
    showcase: "empty-showcase.tsx",
  },
  {
    slug: "event-calendar",
    title: "Event calendar",
    description:
      "Month, week and day views of events you drag to a new time or day and stretch to a new length, with overlaps side by side.",
    showcase: "event-calendar-showcase.tsx",
  },
  {
    slug: "fader",
    title: "Fader",
    description:
      "A mixer-style vertical fader with a decibel scale and a level meter whose peak holds, then falls.",
    showcase: "fader-showcase.tsx",
  },
  {
    slug: "feedback-widget",
    title: "Feedback widget",
    description: "One quick question with thumbs, faces or a score, then room to say why.",
    showcase: "feedback-widget-showcase.tsx",
  },
  {
    slug: "file-upload",
    title: "File upload",
    description:
      "Drop files on a zone or browse for them, with type and size limits and a list that can show upload progress.",
    showcase: "file-upload-showcase.tsx",
  },
  {
    slug: "filter-bar",
    title: "Filter bar",
    description:
      "Filters as chips, like Status is Active or Price > 50, added from a list and edited in place.",
    showcase: "filter-bar-showcase.tsx",
  },
  {
    slug: "form",
    title: "Form",
    description:
      "Forms checked against a schema from Zod, Valibot or any Standard Schema library. No form library needed.",
    showcase: "form-showcase.tsx",
  },
  {
    slug: "funnel",
    title: "Funnel",
    description:
      "Stages that narrow as people drop off, from sent to bought, with the conversion between each.",
    showcase: "funnel-showcase.tsx",
  },
  {
    slug: "gantt",
    title: "Gantt",
    description: "A plan on a time line, with tasks to drag, stretch and join up.",
    showcase: "gantt-showcase.tsx",
  },
  {
    slug: "gauge",
    title: "Gauge",
    description:
      "A half-circle meter for a single reading against its range, like load or a score.",
    showcase: "gauge-showcase.tsx",
  },
  {
    slug: "grid-background",
    title: "Grid background",
    description: "A fine grid that lights up around the pointer, in lines, dots or crosses.",
    showcase: "grid-background-showcase.tsx",
  },
  {
    slug: "heatmap",
    title: "Heatmap",
    description:
      "A grid of cells coloured by value, to find patterns such as the best time to send an email.",
    showcase: "heatmap-showcase.tsx",
  },
  {
    slug: "hold-button",
    title: "Hold button",
    description: "A button you press and hold to confirm, for actions that are hard to undo.",
    showcase: "hold-button-showcase.tsx",
  },
  {
    slug: "hover-card",
    title: "Hover card",
    description:
      "A preview that opens while the pointer rests on a link, such as a profile behind an @mention.",
    showcase: "hover-card-showcase.tsx",
  },
  {
    slug: "image-hotspots",
    title: "Image hotspots",
    description:
      "A picture with spots to press, that can zoom in, lead a tour or let people place their own.",
    showcase: "image-hotspots-showcase.tsx",
    isNew: true,
  },
  {
    slug: "inline-edit",
    title: "Inline edit",
    description: "Text people can rename where it sits: click it, type, press Enter.",
    showcase: "inline-edit-showcase.tsx",
  },
  {
    slug: "image-cropper",
    title: "Image cropper",
    description:
      "Drag, scroll or pinch to frame a picture as a round avatar or any shape, then export the crop at the size you need.",
    showcase: "image-cropper-showcase.tsx",
  },
  {
    slug: "input",
    title: "Input & Field",
    description:
      "A text field, with its label, hint and error from a Field. `@eira/input` installs Field with it.",
    showcase: "input-showcase.tsx",
  },
  {
    slug: "input-group",
    title: "Input group",
    description: "A text field with prefixes, units, icons, buttons or a toolbar attached.",
    showcase: "input-group-showcase.tsx",
  },
  {
    slug: "item",
    title: "Item",
    description: "A row of media, text and actions, the building block of settings and file lists.",
    showcase: "item-showcase.tsx",
  },
  {
    slug: "json-viewer",
    title: "JSON viewer",
    description: "Data as a tree you can fold, search and copy from, such as an API response.",
    showcase: "json-viewer-showcase.tsx",
  },
  {
    slug: "kanban",
    title: "Kanban",
    description: "A board of columns whose cards people drag along, from to do to done.",
    showcase: "kanban-showcase.tsx",
  },
  {
    slug: "kbd",
    title: "Kbd",
    description: "Keyboard keys and shortcuts for menus, tooltips and help text.",
    showcase: "kbd-showcase.tsx",
  },
  {
    slug: "knob",
    title: "Knob",
    description:
      "A rotary control you drag, scroll or key to turn, ready for a synth panel or a MIDI controller.",
    showcase: "knob-showcase.tsx",
  },
  {
    slug: "label",
    title: "Label",
    description:
      "For a checkbox, switch or radio with its text beside it. Inside a Field, FieldLabel does the same job.",
    showcase: "label-showcase.tsx",
  },
  {
    slug: "lightbox",
    title: "Lightbox",
    description: "A grid of thumbnails that open into a full-screen viewer to browse through.",
    showcase: "lightbox-showcase.tsx",
  },
  {
    slug: "list",
    title: "List",
    description:
      "Lists whose items animate in, out and into new positions, so changes are easy to follow.",
    showcase: "list-showcase.tsx",
  },
  {
    slug: "log-viewer",
    title: "Log viewer",
    description:
      "Live output from a build or a server, with its terminal colours, search and levels.",
    showcase: "log-viewer-showcase.tsx",
  },
  {
    slug: "logo-cloud",
    title: "Logo cloud",
    description:
      "The logos of who you work with, in rows, in boxes, scrolling past or taking turns.",
    showcase: "logo-cloud-showcase.tsx",
  },
  {
    slug: "magnetic-button",
    title: "Magnetic button",
    description: "A button that leans towards the pointer as it comes near, and springs back.",
    showcase: "magnetic-button-showcase.tsx",
  },
  {
    slug: "map",
    title: "Map",
    description:
      "Pins, areas and routes on a map to drag, zoom and fly around, with or without streets.",
    showcase: "map-showcase.tsx",
    isNew: true,
  },
  {
    slug: "marquee",
    title: "Marquee",
    description:
      "Content that scrolls past on a loop, such as logos, quotes or a live feed, and slows to a stop when you reach for it.",
    showcase: "marquee-showcase.tsx",
  },
  {
    slug: "masked-input",
    title: "Masked input",
    description:
      "A text field that puts the punctuation in for you: dates, card numbers, reference codes.",
    showcase: "masked-input-showcase.tsx",
  },
  {
    slug: "masonry-gallery",
    title: "Masonry gallery",
    description: "Photos of any shape, fitted together in columns or rows without cropping them.",
    showcase: "masonry-gallery-showcase.tsx",
  },
  {
    slug: "mention-input",
    title: "Mention input",
    description:
      "A text field for comments and messages that suggests people after @ and tags after #.",
    showcase: "mention-input-showcase.tsx",
  },
  {
    slug: "menubar",
    title: "Menubar",
    description: "A bar of menus, like an app's File, Edit and View.",
    showcase: "menubar-showcase.tsx",
  },
  {
    slug: "model-selector",
    title: "Model selector",
    description:
      "A compact picker for the AI model that answers, with what each one costs and can do.",
    showcase: "model-selector-showcase.tsx",
  },
  {
    slug: "morphing-dialog",
    title: "Morphing dialog",
    description:
      "A card that grows into a dialog, its picture and title travelling into place, then plays back into the card when closed.",
    showcase: "morphing-dialog-showcase.tsx",
  },
  {
    slug: "multi-select",
    title: "Multi select",
    description: "A searchable list to pick several options from, each shown as a chip.",
    showcase: "multi-select-showcase.tsx",
  },
  {
    slug: "navigation-menu",
    title: "Navigation menu",
    description: "A site's top navigation, with panels of links that open on hover.",
    showcase: "navigation-menu-showcase.tsx",
  },
  {
    slug: "node-editor",
    title: "Node editor",
    description:
      "Boxes joined by lines on a canvas, for automations, pipelines and anything that flows from step to step.",
    showcase: "node-editor-showcase.tsx",
  },
  {
    slug: "notification-center",
    title: "Notification center",
    description: "A bell with a rolling unread count that opens an inbox grouped by day.",
    showcase: "notification-center-showcase.tsx",
  },
  {
    slug: "number-input",
    title: "Number input",
    description:
      "For quantities, prices and measurements. Shows the number formatted for the locale, and plain digits while you edit.",
    showcase: "number-input-showcase.tsx",
  },
  {
    slug: "number-ticker",
    title: "Number ticker",
    description: "A number whose digits roll to each new value, in any format or locale.",
    showcase: "number-ticker-showcase.tsx",
  },
  {
    slug: "onboarding-checklist",
    title: "Onboarding checklist",
    description:
      "The first steps in a new account, opening one after another, with confetti at the end.",
    showcase: "onboarding-checklist-showcase.tsx",
  },
  {
    slug: "otp-input",
    title: "OTP input",
    description: "One-time codes and PINs, one character per box, with paste and SMS autofill.",
    showcase: "otp-input-showcase.tsx",
  },
  {
    slug: "page-header",
    title: "Page header",
    description:
      "The title, description and actions of a page, with a slim bar that takes over as you scroll.",
    showcase: "page-header-showcase.tsx",
  },
  {
    slug: "pagination",
    title: "Pagination",
    description: "Moves between pages of a long list, with the current page marked.",
    showcase: "pagination-showcase.tsx",
  },
  {
    slug: "password-strength",
    title: "Password strength",
    description:
      "A password field with a meter and a checklist, so people can see how strong a password is as they type it.",
    showcase: "password-strength-showcase.tsx",
  },
  {
    slug: "phone-input",
    title: "Phone input",
    description:
      "A phone number field with a country picker, formatted the way each country writes its numbers.",
    showcase: "phone-input-showcase.tsx",
  },
  {
    slug: "plan-limits",
    title: "Plan limits",
    description: "What a plan allows and how much is left, with a word when something runs low.",
    showcase: "plan-limits-showcase.tsx",
  },
  {
    slug: "popover",
    title: "Popover",
    description:
      "A floating panel for small, related controls, anchored to the button that opens it.",
    showcase: "popover-showcase.tsx",
  },
  {
    slug: "presence",
    title: "Presence",
    description:
      "Who else is here: their avatars, their pointers, what they're working on and who's typing.",
    showcase: "presence-showcase.tsx",
  },
  {
    slug: "pricing-table",
    title: "Pricing table",
    description:
      "Plans side by side, with a monthly and yearly switch and a table to compare them.",
    showcase: "pricing-table-showcase.tsx",
  },
  {
    slug: "progress",
    title: "Progress",
    description:
      "How far a task has got, as a bar or a ring. For content that's loading, use Skeleton.",
    showcase: "progress-showcase.tsx",
  },
  {
    slug: "prompt-input",
    title: "Prompt input",
    description:
      "The message box of an AI chat, with attachments and a send button that becomes stop.",
    showcase: "prompt-input-showcase.tsx",
  },
  {
    slug: "qr-code",
    title: "QR code",
    description: "A QR code for a link or any text, made in the browser, in three styles.",
    showcase: "qr-code-showcase.tsx",
  },
  {
    slug: "query-builder",
    title: "Query builder",
    description:
      "Rules and groups of rules that add up to a question, for segments, reports and advanced searches.",
    showcase: "query-builder-showcase.tsx",
  },
  {
    slug: "radio-group",
    title: "Radio group",
    description: "For choosing exactly one of a few options that should all stay visible.",
    showcase: "radio-group-showcase.tsx",
  },
  {
    slug: "rating",
    title: "Rating",
    description:
      "Stars to give a score, or to show one. Halves, any icon, and a read-only display.",
    showcase: "rating-showcase.tsx",
  },
  {
    slug: "reactions",
    title: "Reactions",
    description:
      "Emoji reactions with rolling counts, like under a message: click to add yours with a pop, and hover to see who reacted.",
    showcase: "reactions-showcase.tsx",
  },
  {
    slug: "recap",
    title: "Recap",
    description:
      "A year in review told as a story: bold slides that play themselves, with moving patterns, big numbers, rankings and a summary card.",
    showcase: "recap-showcase.tsx",
  },
  {
    slug: "resizable",
    title: "Resizable",
    description: "Panels with handles between them that you drag to resize.",
    showcase: "resizable-showcase.tsx",
  },
  {
    slug: "rich-text-editor",
    title: "Rich text editor",
    description:
      "A light editor that formats Markdown as you type, with a toolbar that floats over the selected text.",
    showcase: "rich-text-editor-showcase.tsx",
    dependencyNote:
      "There's no editor library such as Tiptap, Lexical or Quill: editing runs on the browser's own `contenteditable` and editing commands, which keeps it small but means it suits comments, posts and descriptions rather than complex documents.",
  },
  {
    slug: "scroll-area",
    title: "Scroll area",
    description:
      "A scrolling box with slim scrollbars that look the same everywhere, and soft fades at the edges.",
    showcase: "scroll-area-showcase.tsx",
  },
  {
    slug: "scroll-reveal",
    title: "Scroll reveal",
    description: "Brings content in as you scroll to it, one after another if you like.",
    showcase: "scroll-reveal-showcase.tsx",
  },
  {
    slug: "segmented-bar",
    title: "Segmented bar",
    description: "One bar split into shares with a legend, such as orders by size.",
    showcase: "segmented-bar-showcase.tsx",
  },
  {
    slug: "select",
    title: "Select",
    description:
      "For choosing one option from a short, fixed list. For long lists that people search, use Combobox.",
    showcase: "select-showcase.tsx",
  },
  {
    slug: "separator",
    title: "Separator",
    description: "A thin line between groups of content, across or down, with an optional label.",
    showcase: "separator-showcase.tsx",
  },
  {
    slug: "settings-layout",
    title: "Settings layout",
    description:
      "Sections listed at the side, rows of controls, and a bar that slides up when there is something to save.",
    showcase: "settings-layout-showcase.tsx",
  },
  {
    slug: "share-dialog",
    title: "Share dialog",
    description: "Invite people by email, change what they can do and share a link.",
    showcase: "share-dialog-showcase.tsx",
  },
  {
    slug: "sheet",
    title: "Sheet",
    description: "A side panel for settings, details or navigation.",
    showcase: "sheet-showcase.tsx",
  },
  {
    slug: "sidebar",
    title: "Sidebar",
    description:
      "Navigation with groups, collapsible sections, badges and sub-menus. The highlight slides to the active item with a spring.",
    showcase: "sidebar-showcase.tsx",
  },
  {
    slug: "sign-in-form",
    title: "Sign-in form",
    description:
      "Signing in and signing up, with a password, a code by email, a passkey or another account.",
    showcase: "sign-in-form-showcase.tsx",
  },
  {
    slug: "signature-pad",
    title: "Signature pad",
    description: "Sign by drawing or by typing a name, for forms and agreements.",
    showcase: "signature-pad-showcase.tsx",
  },
  {
    slug: "skeleton",
    title: "Skeleton",
    description:
      "Placeholders shaped like the content that's loading, so the page doesn't jump when it arrives.",
    showcase: "skeleton-showcase.tsx",
  },
  {
    slug: "slider",
    title: "Slider",
    description:
      "For picking a value, or a range, where the rough position matters more than the exact number.",
    showcase: "slider-showcase.tsx",
  },
  {
    slug: "sortable-list",
    title: "Sortable list",
    description: "A list people put in their own order, by dragging or from the keyboard.",
    showcase: "sortable-list-showcase.tsx",
  },
  {
    slug: "source-cards",
    title: "Source cards",
    description: "Citations and cards that show where an AI's answer came from.",
    showcase: "source-cards-showcase.tsx",
  },
  {
    slug: "sparkline",
    title: "Sparkline",
    description: "A tiny chart without axes, for showing a trend in a card or a table cell.",
    showcase: "sparkline-showcase.tsx",
  },
  {
    slug: "speed-dial",
    title: "Speed dial",
    description: "A round button in the corner that opens into a few more, in a line or an arc.",
    showcase: "speed-dial-showcase.tsx",
  },
  {
    slug: "spinner",
    title: "Spinner",
    description: "Shows that something is loading when you can't say how long it will take.",
    showcase: "spinner-showcase.tsx",
  },
  {
    slug: "spreadsheet",
    title: "Spreadsheet",
    description:
      "A sheet of cells with formulas, copy and paste, undo and fill, for budgets, quotes and lists.",
    showcase: "spreadsheet-showcase.tsx",
  },
  {
    slug: "stat",
    title: "Stat",
    description: "A dashboard number with its trend and a sparkline.",
    showcase: "stat-showcase.tsx",
  },
  {
    slug: "step-sequencer",
    title: "Step sequencer",
    description:
      "A grid of steps per track with a sweeping playhead, for drum patterns, or schedules over a week.",
    showcase: "step-sequencer-showcase.tsx",
  },
  {
    slug: "stepper",
    title: "Stepper",
    description: "Progress through a wizard or checkout, one numbered step at a time.",
    showcase: "stepper-showcase.tsx",
  },
  {
    slug: "switch",
    title: "Switch",
    description: "For settings that apply as soon as they change, with no save button.",
    showcase: "switch-showcase.tsx",
  },
  {
    slug: "table",
    title: "Table",
    description: "Rows of data with sortable columns and row selection.",
    showcase: "table-showcase.tsx",
  },
  {
    slug: "tabs",
    title: "Tabs",
    description: "Switch between views that share one place on the page.",
    showcase: "tabs-showcase.tsx",
  },
  {
    slug: "tag-input",
    title: "Tag input",
    description: "Turns what you type or paste into tags, for topics, labels or recipients.",
    showcase: "tag-input-showcase.tsx",
  },
  {
    slug: "testimonials",
    title: "Testimonials",
    description: "What people say about you, packed together, scrolling past or one at a time.",
    showcase: "testimonials-showcase.tsx",
  },
  {
    slug: "text-effect",
    title: "Text effect",
    description: "Headings and lines that animate in: rising, typing or scrambling.",
    showcase: "text-effect-showcase.tsx",
  },
  {
    slug: "textarea",
    title: "Textarea",
    description:
      "Multi-line text that can grow as you type. Like Input, it joins a Field and shakes when it turns invalid.",
    showcase: "textarea-showcase.tsx",
  },
  {
    slug: "time-picker",
    title: "Time picker",
    description: "A time of day, typed part by part or picked from a list.",
    showcase: "time-picker-showcase.tsx",
  },
  {
    slug: "timeline",
    title: "Timeline",
    description: "Events in order: an activity feed, an order&apos;s journey, a release pipeline.",
    showcase: "timeline-showcase.tsx",
  },
  {
    slug: "toast",
    title: "Toast",
    description:
      "Short messages about something that just happened. Add `<Toaster />` once near the root of the app, then call `toast()` from anywhere.",
    showcase: "toast-showcase.tsx",
  },
  {
    slug: "toggle",
    title: "Toggle",
    description: "Buttons that stay pressed, alone or in groups where one or several can be on.",
    showcase: "toggle-showcase.tsx",
  },
  {
    slug: "token-usage",
    title: "Token usage",
    description: "How full an AI model's context window is, and what filled it.",
    showcase: "token-usage-showcase.tsx",
  },
  {
    slug: "tooltip",
    title: "Tooltip",
    description:
      "Short labels on hover or keyboard focus, mostly for icon buttons. Keep anything someone needs to act on out of them.",
    showcase: "tooltip-showcase.tsx",
  },
  {
    slug: "tour",
    title: "Tour",
    description:
      "A guided walk through a page, one spotlighted element at a time, for onboarding and new features.",
    showcase: "tour-showcase.tsx",
  },
  {
    slug: "trace",
    title: "Trace",
    description: "What an AI agent did on the way to its answer, step by step, as it happens.",
    showcase: "trace-showcase.tsx",
  },
  {
    slug: "tree-view",
    title: "Tree view",
    description:
      "Nested items that open in place: files, categories, permissions. Full keyboard support and optional checkboxes.",
    showcase: "tree-view-showcase.tsx",
  },
  {
    slug: "treemap",
    title: "Treemap",
    description:
      "Nested tiles sized by value, such as revenue by category, that zoom into a category when chosen.",
    showcase: "treemap-showcase.tsx",
  },
  {
    slug: "video-player",
    title: "Video player",
    description: "A video with chapters, captions, speed, previews and keyboard shortcuts.",
    showcase: "video-player-showcase.tsx",
  },
  {
    slug: "virtual-list",
    title: "Virtual list",
    description:
      "A list that scrolls smoothly through tens of thousands of rows, by drawing only the ones in view.",
    showcase: "virtual-list-showcase.tsx",
  },
  {
    slug: "voice-input",
    title: "Voice input",
    description:
      "A microphone button that opens into a live waveform and hands you the recording or its words.",
    showcase: "voice-input-showcase.tsx",
  },
];

export function findComponentPage(slug: string) {
  return componentPages.find((page) => page.slug === slug);
}
