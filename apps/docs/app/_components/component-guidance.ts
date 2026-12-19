/**
 * When to choose each component, and what to choose instead. Shown on the component's page and
 * in its Markdown, and copied into the agent skill, so all three always say the same.
 * registry:check fails if one is missing, names a component that doesn't exist, or disagrees
 * with the tables in the skill.
 */
export type Guidance = {
  /** The page's title in search results, before "— Eira". Says what it is in common words. */
  title: string;
  /** Each completes "Use it…". */
  use: string[];
  /** Each need completes "To…", followed by the component that suits it better. */
  instead: [need: string, slug: string][];
};

export const componentGuidance: Record<string, Guidance> = {
  accordion: {
    title: "React Accordion component for FAQs and settings",
    use: [
      "for several sections people read one or two of",
      "when the headings alone tell people where to look",
    ],
    instead: [
      ["show or hide a single section", "collapsible"],
      ["switch between views of equal weight", "tabs"],
    ],
  },
  "address-autocomplete": {
    title: "React address autocomplete input",
    use: [
      "in checkouts and sign-ups, to save typing a whole address",
      "with the address service you already have",
    ],
    instead: [
      ["pick from a list you hold yourself", "combobox"],
      ["show a place", "map"],
    ],
  },
  alert: {
    title: "React Alert component for errors and notices",
    use: [
      "for a message that matters until it's dealt with",
      "next to what it's about, such as above a form that failed",
    ],
    instead: [
      ["confirm something that just happened", "toast"],
      ["tell everyone something, across the top", "announcement-banner"],
      ["ask before doing something", "alert-dialog"],
    ],
  },
  "alert-dialog": {
    title: "React confirmation dialog (Alert dialog)",
    use: [
      "before something hard to undo, such as deleting a project",
      "when the question needs an answer before anything else",
    ],
    instead: [
      ["do a task in a window", "dialog"],
      ["confirm without a question", "hold-button"],
      ["offer undo afterwards", "toast"],
    ],
  },
  "announcement-banner": {
    title: "React announcement banner",
    use: [
      "for news that concerns every page, such as a sale or planned downtime",
      "when people should be able to close it for good",
    ],
    instead: [
      ["say something about one part of a page", "alert"],
      ["ask about cookies", "cookie-consent"],
    ],
  },
  "artifact-panel": {
    title: "React artifact panel for AI chat",
    use: [
      "when an AI makes documents, pages or code worth keeping beside the chat",
      "when people compare or go back to earlier versions",
    ],
    instead: [
      ["show a short piece of code in an answer", "code-block"],
      ["split a page into panels you can resize", "resizable"],
    ],
  },
  "aspect-ratio": {
    title: "React Aspect Ratio component",
    use: [
      "to keep room for a picture, video or embed before it loads",
      "when the width changes and the shape shouldn't",
    ],
    instead: [["arrange photos of different shapes", "masonry-gallery"]],
  },
  "audio-player": {
    title: "React audio player with waveform",
    use: ["for music, podcasts and voice messages", "when people will want to jump to a moment"],
    instead: [
      ["record someone's voice", "voice-input"],
      ["play a video", "video-player"],
    ],
  },
  "aurora-background": {
    title: "React aurora background effect",
    use: [
      "behind one hero or section that should feel special",
      "with little text on top, so it stays easy to read",
    ],
    instead: [["have something calmer and more technical", "grid-background"]],
  },
  avatar: {
    title: "React Avatar component with initials fallback",
    use: ["next to a name, a comment or a message", "in a group, to show who's involved"],
    instead: [
      ["show who's here right now", "presence"],
      ["let someone crop their picture", "image-cropper"],
    ],
  },
  badge: {
    title: "React Badge component for status and counts",
    use: [
      "for a word or two of status, category or count",
      "in tables, lists and headings, beside what it describes",
    ],
    instead: [
      ["let people add and remove labels", "tag-input"],
      ["explain something in a sentence", "alert"],
    ],
  },
  "bar-list": {
    title: "React bar list for rankings",
    use: [
      "to rank things by size, such as top pages or products",
      "when the names matter as much as the numbers",
    ],
    instead: [
      ["show change over time", "chart"],
      ["split a whole into shares", "segmented-bar"],
      ["show people dropping off step by step", "funnel"],
    ],
  },
  "bento-grid": {
    title: "React bento grid layout",
    use: [
      "to show what a product does, with the best parts larger",
      "on a landing page, for four to eight features",
    ],
    instead: [
      ["show photos", "masonry-gallery"],
      ["hold ordinary content", "card"],
    ],
  },
  breadcrumb: {
    title: "React Breadcrumb navigation",
    use: [
      "on sites and apps more than two levels deep",
      "when people arrive in the middle, such as from a search",
    ],
    instead: [
      ["show progress through steps", "stepper"],
      ["go between sections side by side", "tabs"],
    ],
  },
  bubble: {
    title: "React chat bubbles for messaging",
    use: ["for messages between people", "when you need a typing indicator and grouping by sender"],
    instead: [
      ["show a conversation with an AI", "chat-thread"],
      ["discuss one thing on a page", "comment-thread"],
    ],
  },
  button: {
    title: "React Button component with loading state",
    use: [
      "for anything that does something: save, send, delete",
      "with one primary button in view, and quieter variants for the rest",
    ],
    instead: [
      ["turn something on or off", "toggle"],
      ["join related buttons into one", "button-group"],
      ["confirm by pressing and holding", "hold-button"],
    ],
  },
  "button-group": {
    title: "React button group and split button",
    use: [
      "for a main action with a menu of variations",
      "to join a few actions that belong together",
    ],
    instead: [
      ["choose one of several options", "toggle"],
      ["fold many actions away", "dropdown-menu"],
    ],
  },
  calendar: {
    title: "React Calendar component for dates and ranges",
    use: [
      "when the month should stay in view, such as for bookings",
      "inside something of your own",
    ],
    instead: [
      ["pick a date in a form", "date-picker"],
      ["show events", "event-calendar"],
    ],
  },
  card: {
    title: "React Card component",
    use: [
      "to group content and actions that belong together",
      "when there are several of them side by side",
    ],
    instead: [
      ["show one number with its trend", "stat"],
      ["list rows with a picture, text and actions", "item"],
      ["show off features of different sizes", "bento-grid"],
    ],
  },
  carousel: {
    title: "React Carousel with swipe and drag",
    use: [
      "for a few slides of equal weight, such as product photos",
      "when seeing only the first is fine, as many people will",
    ],
    instead: [
      ["open photos full screen", "lightbox"],
      ["keep things moving by themselves", "marquee"],
    ],
  },
  "cart-drawer": {
    title: "React shopping cart drawer",
    use: [
      "to show the cart without leaving the shop",
      "when people change quantities before paying",
    ],
    instead: [["show other details at the side", "sheet"]],
  },
  chart: {
    title: "React charts: bar, area, line and donut",
    use: [
      "to compare values over time or between groups",
      "when people will want to read exact values",
    ],
    instead: [
      ["show a trend in a small space", "sparkline"],
      ["rank things by size", "bar-list"],
      ["find patterns across two scales, such as day and hour", "heatmap"],
    ],
  },
  "chat-thread": {
    title: "React AI chat component with streaming Markdown",
    use: [
      "for a conversation with an AI model",
      "when answers arrive bit by bit, with sources, copy and retry",
    ],
    instead: [
      ["show messages between people", "bubble"],
      ["write the message", "prompt-input"],
      ["show the steps an agent took", "trace"],
    ],
  },
  checkbox: {
    title: "React Checkbox component",
    use: ["to choose any number of a few options", "to agree to something before submitting"],
    instead: [
      ["turn something on at once", "switch"],
      ["choose exactly one", "radio-group"],
      ["choose several from a long list", "multi-select"],
    ],
  },
  "code-block": {
    title: "React code block with syntax highlighting",
    use: ["to show code people will read or copy", "with marked lines, to point at what matters"],
    instead: [
      ["show what changed", "diff-viewer"],
      ["explore data", "json-viewer"],
      ["show a build's output", "log-viewer"],
    ],
  },
  collapsible: {
    title: "React Collapsible component",
    use: [
      "to tuck away one section, such as advanced settings",
      "when most people won't need what's inside",
    ],
    instead: [
      ["fold several sections", "accordion"],
      ["show a tree of items", "tree-view"],
    ],
  },
  "color-picker": {
    title: "React color picker with hex, swatches and eyedropper",
    use: ["when people choose any colour they like", "with swatches, to steer them to a palette"],
    instead: [["offer only a few fixed colours", "radio-group"]],
  },
  combobox: {
    title: "React Combobox: searchable select",
    use: [
      "to pick one from a list too long to scan",
      "when people know the name of what they want",
    ],
    instead: [
      ["pick from a short, fixed list", "select"],
      ["pick several", "multi-select"],
      ["find any action or page", "command"],
    ],
  },
  command: {
    title: "React command palette (⌘K menu)",
    use: ["to reach any page or action from the keyboard", "in apps people use every day"],
    instead: [
      ["fill in a field from a list", "combobox"],
      ["list the actions for one thing", "dropdown-menu"],
    ],
  },
  "comment-thread": {
    title: "React comment thread with replies and mentions",
    use: [
      "to discuss one thing, such as a task or a spot in a design",
      "when a discussion can be settled",
    ],
    instead: [
      ["have an ongoing chat", "bubble"],
      ["only react", "reactions"],
    ],
  },
  compare: {
    title: "React before and after image slider",
    use: [
      "to show an edit, a redesign or a before and after",
      "when both versions line up exactly",
    ],
    instead: [
      ["show changes in text", "diff-viewer"],
      ["compare plans", "pricing-table"],
    ],
  },
  confetti: {
    title: "React confetti animation",
    use: [
      "for a real milestone, such as finishing setup",
      "once, not every time something is saved",
    ],
    instead: [["confirm something ordinary", "toast"]],
  },
  "context-menu": {
    title: "React right-click context menu",
    use: [
      "for quicker ways to actions that are also somewhere visible",
      "on files, rows and canvases, where people try a right-click",
    ],
    instead: [
      ["open a menu from a button", "dropdown-menu"],
      ["give an app File and Edit menus", "menubar"],
    ],
  },
  "cookie-consent": {
    title: "React cookie consent banner",
    use: [
      "when you set cookies that need permission",
      "when your own scripts check the answer before they start",
    ],
    instead: [["share news", "announcement-banner"]],
  },
  "copy-button": {
    title: "React copy to clipboard button",
    use: [
      "next to anything people paste elsewhere: links, codes, commands",
      "when they should see that it worked",
    ],
    instead: [
      ["show code with its own copy button", "code-block"],
      ["invite people to something", "share-dialog"],
    ],
  },
  countdown: {
    title: "React countdown timer with flip cards",
    use: [
      "for a launch, an event or an offer with a real end",
      "when something should happen as it ends",
    ],
    instead: [
      ["roll a number to a new value", "number-ticker"],
      ["show progress", "progress"],
    ],
  },
  "currency-input": {
    title: "React currency input for money",
    use: [
      "for prices, budgets and payments",
      "when the symbol and separators should follow the country",
    ],
    instead: [["enter a quantity", "number-input"]],
  },
  "data-table": {
    title: "React data table with sorting, search and selection",
    use: [
      "for records people search, sort, select or page through",
      "with a fixed height, for thousands of rows",
    ],
    instead: [
      ["show a small, plain table", "table"],
      ["edit cells and use formulas", "spreadsheet"],
      ["scroll through a long list that isn't a table", "virtual-list"],
    ],
  },
  "date-picker": {
    title: "React date picker and date range picker",
    use: [
      "for a date or a range in a form or a filter",
      "with presets such as “Last 7 days”, for reports",
    ],
    instead: [
      ["keep the month in view", "calendar"],
      ["pick a time", "time-picker"],
    ],
  },
  dialog: {
    title: "React Dialog (modal) component",
    use: [
      "for a short task that needs full attention, such as renaming",
      "when people will be back where they were in a moment",
    ],
    instead: [
      ["confirm something hard to undo", "alert-dialog"],
      ["show details or a longer form beside the page", "sheet"],
      ["show a few controls by a button", "popover"],
      ["show options from the bottom of a phone", "drawer"],
      ["grow a card into its details", "morphing-dialog"],
      ["rename something where it is", "inline-edit"],
    ],
  },
  "diff-viewer": {
    title: "React diff viewer, inline and side by side",
    use: [
      "to show what changed between two versions of a text",
      "to review an edit before accepting it",
    ],
    instead: [
      ["compare two pictures", "compare"],
      ["show code as it is", "code-block"],
    ],
  },
  dock: {
    title: "React dock with magnifying icons, like macOS",
    use: [
      "for a handful of tools or apps people switch between",
      "as a playful touch where there's room around it",
    ],
    instead: [
      ["hold an app's main navigation", "sidebar"],
      ["open a few quick actions", "speed-dial"],
    ],
  },
  drawer: {
    title: "React Drawer with drag to close",
    use: [
      "for options or filters from the bottom of a phone",
      "when dragging it away feels natural",
    ],
    instead: [
      ["show details at the side of a desktop page", "sheet"],
      ["do a short, focused task", "dialog"],
    ],
  },
  "dropdown-menu": {
    title: "React dropdown menu with submenus and shortcuts",
    use: ["for a list of actions behind one button", "when showing every action would be too much"],
    instead: [
      ["choose a value in a form", "select"],
      ["show controls or other content", "popover"],
      ["open a menu with a right-click", "context-menu"],
    ],
  },
  "emoji-picker": {
    title: "React emoji picker with search and skin tones",
    use: ["in message boxes, statuses and editors", "when any emoji will do"],
    instead: [
      ["react to a message with one click", "reactions"],
      ["give a score", "rating"],
    ],
  },
  empty: {
    title: "React empty state component",
    use: [
      "where a list, a search or an inbox has nothing in it yet",
      "with one clear action to get started",
    ],
    instead: [
      ["hold the place of content that's loading", "skeleton"],
      ["say that something failed", "alert"],
    ],
  },
  "event-calendar": {
    title: "React event calendar and scheduler",
    use: [
      "to see and plan events by month, week or day",
      "when people move and stretch them by dragging",
    ],
    instead: [
      ["pick a date", "date-picker"],
      ["plan tasks that depend on each other", "gantt"],
    ],
  },
  fader: {
    title: "React audio fader with level meter",
    use: ["for volume in a mixer or a sound app", "when the level should show beside the control"],
    instead: [
      ["pick a value in an ordinary form", "slider"],
      ["save space with a round control", "knob"],
    ],
  },
  "feedback-widget": {
    title: "React feedback widget",
    use: [
      "to ask one quick question, such as “Was this helpful?”",
      "when a short comment afterwards would help",
    ],
    instead: [
      ["only collect stars", "rating"],
      ["ask many questions", "form"],
    ],
  },
  "file-upload": {
    title: "React file upload with drag and drop",
    use: [
      "when people send one or more files",
      "with limits on type and size, explained before they choose",
    ],
    instead: [
      ["frame a picture after choosing it", "image-cropper"],
      ["attach files to an AI chat", "prompt-input"],
    ],
  },
  "filter-bar": {
    title: "React filter bar with editable chips",
    use: [
      "to filter a list by several properties at once",
      "when people should see and change each filter in place",
    ],
    instead: [
      ["nest rules in groups", "query-builder"],
      ["filter by one thing", "select"],
    ],
  },
  form: {
    title: "React form with Zod validation, no form library",
    use: [
      "for forms with rules to check, from Zod, Valibot or others",
      "when the server can send back errors too",
    ],
    instead: [
      ["change settings and save them together", "settings-layout"],
      ["sign people in", "sign-in-form"],
      ["have a single field", "input"],
    ],
  },
  funnel: {
    title: "React funnel chart for conversion",
    use: [
      "to show where people drop off between steps",
      "for three to seven steps in a fixed order",
    ],
    instead: [
      ["rank things that aren't steps", "bar-list"],
      ["show change over time", "chart"],
    ],
  },
  gantt: {
    title: "React Gantt chart with drag and dependencies",
    use: ["to plan work that takes days or weeks and overlaps", "when some tasks wait for others"],
    instead: [
      ["track work by status", "kanban"],
      ["plan meetings and events", "event-calendar"],
      ["show what already happened", "timeline"],
    ],
  },
  gauge: {
    title: "React gauge chart",
    use: [
      "for one reading in a known range, such as load or a score",
      "when it matters whether it's low, fine or high",
    ],
    instead: [
      ["show how far a task has got", "progress"],
      ["show a number with its trend", "stat"],
    ],
  },
  "grid-background": {
    title: "React interactive grid background",
    use: ["behind a hero or an empty canvas", "when you want texture without drawing attention"],
    instead: [["have soft, drifting colour", "aurora-background"]],
  },
  heatmap: {
    title: "React heatmap chart",
    use: [
      "to find patterns across two scales, such as day and hour",
      "when the pattern matters more than exact numbers",
    ],
    instead: [
      ["compare a few values exactly", "chart"],
      ["show parts of a whole in groups", "treemap"],
    ],
  },
  "hold-button": {
    title: "React hold to confirm button",
    use: [
      "for something hard to undo that people do often",
      "when a dialog each time would get in the way",
    ],
    instead: [
      ["explain what will happen first", "alert-dialog"],
      ["do something harmless", "button"],
    ],
  },
  "hover-card": {
    title: "React hover card for link previews",
    use: [
      "to preview what a link leads to, such as a profile",
      "when nothing in it is essential, as phones can't hover",
    ],
    instead: [
      ["name an icon button", "tooltip"],
      ["show controls to use", "popover"],
    ],
  },
  "image-hotspots": {
    title: "React image hotspots with tooltips and tours",
    use: [
      "to explain parts of a picture, such as a room or a product",
      "when people should place the spots themselves",
    ],
    instead: [
      ["mark real places", "map"],
      ["guide people through your app", "tour"],
    ],
  },
  "inline-edit": {
    title: "React inline edit text",
    use: [
      "for names and titles people change now and then",
      "when opening a form would be too much",
    ],
    instead: [
      ["change several things at once", "dialog"],
      ["always show a field", "input"],
    ],
  },
  "image-cropper": {
    title: "React image cropper for avatars and photos",
    use: [
      "when a picture has to fit a shape, such as a round avatar",
      "right after someone chooses a file",
    ],
    instead: [
      ["choose the file", "file-upload"],
      ["show a picture in a fixed shape", "aspect-ratio"],
    ],
  },
  input: {
    title: "React Input and Field with label and error",
    use: [
      "for short text, such as a name or an email",
      "always in a Field, which connects its label, hint and error",
    ],
    instead: [
      ["write more than a line", "textarea"],
      ["add an icon, unit or button", "input-group"],
      ["enter a number", "number-input"],
      ["enter money", "currency-input"],
      ["enter a date", "date-picker"],
      ["enter a time", "time-picker"],
      ["follow a fixed format", "masked-input"],
      ["choose files", "file-upload"],
    ],
  },
  "input-group": {
    title: "React input with icon, prefix or button",
    use: [
      "to put an icon, a unit or a button in a field",
      "for search boxes, web addresses and measurements",
    ],
    instead: [
      ["have just the field", "input"],
      ["enter money", "currency-input"],
      ["write to an AI", "prompt-input"],
    ],
  },
  item: {
    title: "React list item with media and actions",
    use: [
      "for rows with a picture, text and actions",
      "in settings, file lists and lists of people",
    ],
    instead: [
      ["compare columns", "table"],
      ["animate rows as they come and go", "list"],
      ["hold more than a row", "card"],
    ],
  },
  "json-viewer": {
    title: "React JSON viewer with folding and search",
    use: ["to explore an API response or an event", "when people need to copy a value or its path"],
    instead: [
      ["show JSON as plain code", "code-block"],
      ["show files or categories", "tree-view"],
    ],
  },
  kanban: {
    title: "React Kanban board with drag and drop",
    use: [
      "to track work through stages, from to do to done",
      "when people move cards as things change",
    ],
    instead: [
      ["plan work by date", "gantt"],
      ["put a single list in order", "sortable-list"],
    ],
  },
  kbd: {
    title: "React Kbd component for keyboard shortcuts",
    use: [
      "to teach a shortcut in help text, menus and tooltips",
      "when the keys should light up as they're pressed",
    ],
    instead: [["show code", "code-block"]],
  },
  knob: {
    title: "React knob (rotary) control",
    use: [
      "for many settings in little space, as on a synth",
      "when turning is how people expect it to work",
    ],
    instead: [
      ["pick a value in an ordinary form", "slider"],
      ["set volume with a meter", "fader"],
    ],
  },
  label: {
    title: "React Label component",
    use: ["beside a checkbox, a switch or a radio button"],
    instead: [["label a text field, with a hint and an error", "input"]],
  },
  lightbox: {
    title: "React lightbox image gallery",
    use: [
      "for photos worth seeing large, such as a product's",
      "when people go from one to the next",
    ],
    instead: [
      ["fit photos of many shapes together", "masonry-gallery"],
      ["step through slides on the page", "carousel"],
    ],
  },
  list: {
    title: "React animated list",
    use: [
      "when items are added, removed or reordered while people watch",
      "for a live feed on a landing page",
    ],
    instead: [
      ["let people reorder by dragging", "sortable-list"],
      ["draw thousands of rows", "virtual-list"],
    ],
  },
  "log-viewer": {
    title: "React log viewer with ANSI colors and search",
    use: [
      "for live output from a build or a server",
      "when people look for the error in thousands of lines",
    ],
    instead: [
      ["show a few lines of code", "code-block"],
      ["show what an AI agent did", "trace"],
    ],
  },
  "logo-cloud": {
    title: "React logo cloud for customers and partners",
    use: ["to show who uses or supports you", "near the top of a landing page"],
    instead: [
      ["share what they say", "testimonials"],
      ["scroll other content past", "marquee"],
    ],
  },
  "magnetic-button": {
    title: "React magnetic button effect",
    use: ["for the one main action on a landing page", "where there's empty space around it"],
    instead: [["do everyday things in an app", "button"]],
  },
  map: {
    title: "React map with pins, areas and routes",
    use: [
      "to show where things are, with or without streets",
      "when you'd rather not add a map library",
    ],
    instead: [
      ["mark spots on a picture", "image-hotspots"],
      ["only ask for an address", "address-autocomplete"],
    ],
  },
  marquee: {
    title: "React marquee for logos and quotes",
    use: [
      "to show many small things that nobody has to read all of",
      "for logos, quotes or a ticker",
    ],
    instead: [
      ["let people control what they see", "carousel"],
      ["show logos in other ways too", "logo-cloud"],
    ],
  },
  "masked-input": {
    title: "React masked input for dates, cards and codes",
    use: ["for codes with a fixed format", "when the punctuation shouldn't be people's job"],
    instead: [
      ["enter a phone number", "phone-input"],
      ["enter a one-time code", "otp-input"],
      ["pick a date from a calendar", "date-picker"],
    ],
  },
  "masonry-gallery": {
    title: "React masonry grid for photo galleries",
    use: ["for photos of many shapes that shouldn't be cropped", "when people filter them"],
    instead: [
      ["show matching thumbnails", "lightbox"],
      ["lay out features", "bento-grid"],
    ],
  },
  "mention-input": {
    title: "React mention input for @people and #tags",
    use: [
      "in comments and messages that should reach someone",
      "when text stays plain apart from mentions and tags",
    ],
    instead: [
      ["format text", "rich-text-editor"],
      ["add only labels", "tag-input"],
    ],
  },
  menubar: {
    title: "React Menubar with File and Edit menus",
    use: [
      "in editors and tools with many commands",
      "when people know desktop apps and look for File and Edit",
    ],
    instead: [
      ["link to a site's pages", "navigation-menu"],
      ["open one menu", "dropdown-menu"],
    ],
  },
  "model-selector": {
    title: "React AI model selector",
    use: ["when people choose which model answers", "when price and abilities help them decide"],
    instead: [["choose from a plain list", "select"]],
  },
  "morphing-dialog": {
    title: "React morphing dialog: cards that expand",
    use: [
      "when a card opens into more of itself",
      "for a few rich cards, such as projects or recipes",
    ],
    instead: [
      ["do a task", "dialog"],
      ["only enlarge pictures", "lightbox"],
    ],
  },
  "multi-select": {
    title: "React multi-select with search and chips",
    use: ["to pick several from a list too long to show", "when the choices should stay visible"],
    instead: [
      ["pick one", "combobox"],
      ["pick from a few that all fit", "checkbox"],
      ["let people make up their own", "tag-input"],
    ],
  },
  "navigation-menu": {
    title: "React navigation menu with dropdown panels",
    use: [
      "at the top of a website with many pages",
      "when groups of links need a few words of explanation",
    ],
    instead: [
      ["move around an app", "sidebar"],
      ["run commands", "menubar"],
    ],
  },
  "node-editor": {
    title: "React node editor for workflows",
    use: ["when people build automations or pipelines", "when things split, join or loop"],
    instead: [
      ["show fixed steps in order", "stepper"],
      ["write rules for a filter", "query-builder"],
    ],
  },
  "notification-center": {
    title: "React notification center with unread count",
    use: ["for what happened while someone was away", "when they come back to it later"],
    instead: [
      ["say something just happened", "toast"],
      ["show the history of one thing", "timeline"],
    ],
  },
  "number-input": {
    title: "React number input with steppers",
    use: ["for quantities and measurements", "when people nudge the value up and down"],
    instead: [
      ["enter money", "currency-input"],
      ["choose roughly", "slider"],
      ["enter a code made of digits", "otp-input"],
    ],
  },
  "number-ticker": {
    title: "React animated number counter",
    use: ["when a number changes while people look at it", "to bring one key figure to life"],
    instead: [
      ["add a label and a trend", "stat"],
      ["count down to a moment", "countdown"],
    ],
  },
  "onboarding-checklist": {
    title: "React onboarding checklist",
    use: [
      "for the first three to six things to do in a new account",
      "when they can be done in any order, over days",
    ],
    instead: [
      ["point things out on the page", "tour"],
      ["do steps in order, in one go", "stepper"],
    ],
  },
  "otp-input": {
    title: "React OTP input for one-time codes",
    use: [
      "for a code sent by email or SMS, or a PIN",
      "when people paste it or the phone fills it in",
    ],
    instead: [
      ["have the whole sign-in", "sign-in-form"],
      ["enter a longer code", "masked-input"],
    ],
  },
  "page-header": {
    title: "React page header with sticky actions",
    use: [
      "at the top of every page in an app",
      "when its actions should stay at hand while scrolling",
    ],
    instead: [
      ["title a part of a page", "card"],
      ["only show where you are", "breadcrumb"],
    ],
  },
  pagination: {
    title: "React Pagination component",
    use: [
      "for long lists people return to, such as search results",
      "when a page's address should be shareable",
    ],
    instead: [
      ["page through a table", "data-table"],
      ["scroll without pages", "virtual-list"],
    ],
  },
  "password-strength": {
    title: "React password strength meter",
    use: ["where people choose a new password", "when there are rules to meet"],
    instead: [
      ["have the whole sign-up", "sign-in-form"],
      ["ask for a password they already have", "input"],
    ],
  },
  "phone-input": {
    title: "React phone number input with country picker",
    use: ["for phone numbers from more than one country"],
    instead: [
      ["type other fixed formats", "masked-input"],
      ["enter the code you text them", "otp-input"],
    ],
  },
  "plan-limits": {
    title: "React usage limits and upgrade prompts",
    use: ["to show how much of a plan is used", "when people should know before they run out"],
    instead: [
      ["compare plans", "pricing-table"],
      ["show an AI model's memory", "token-usage"],
    ],
  },
  popover: {
    title: "React Popover component",
    use: ["for a few controls that belong to a button", "when people should still see the page"],
    instead: [
      ["list actions", "dropdown-menu"],
      ["name an icon button", "tooltip"],
      ["preview a link", "hover-card"],
      ["do a task with several steps", "dialog"],
    ],
  },
  presence: {
    title: "React presence: live cursors and avatars",
    use: [
      "when several people work on the same thing at once",
      "to show where they are and who's typing",
    ],
    instead: [
      ["show who it belongs to", "avatar"],
      ["invite people", "share-dialog"],
    ],
  },
  "pricing-table": {
    title: "React pricing table with monthly and yearly switch",
    use: [
      "to help people choose between two to four plans",
      "when details need a full comparison below",
    ],
    instead: [["show how much of a plan is used", "plan-limits"]],
  },
  progress: {
    title: "React progress bar and progress ring",
    use: ["when you know how far a task has got", "for uploads, imports and goals"],
    instead: [
      ["wait without knowing how long", "spinner"],
      ["hold the place of content", "skeleton"],
      ["show a reading in a range", "gauge"],
      ["split a whole into shares", "segmented-bar"],
    ],
  },
  "prompt-input": {
    title: "React AI prompt input with attachments",
    use: ["to write to an AI model", "when sending turns into stopping while it answers"],
    instead: [
      ["show the conversation", "chat-thread"],
      ["write to people, with mentions", "mention-input"],
      ["speak instead", "voice-input"],
    ],
  },
  "qr-code": {
    title: "React QR code generator",
    use: ["to move something from a screen to a phone", "for tickets, sign-ins and print"],
    instead: [["share a link on the same device", "copy-button"]],
  },
  "query-builder": {
    title: "React query builder with nested rules",
    use: ["for segments, reports and advanced searches", "when people need both “and” and “or”"],
    instead: [["add a few simple filters", "filter-bar"]],
  },
  "radio-group": {
    title: "React Radio Group component",
    use: ["to choose one of two to five options", "when seeing them all helps people decide"],
    instead: [
      ["choose from more options", "select"],
      ["choose several", "checkbox"],
      ["switch a view in a toolbar", "toggle"],
    ],
  },
  rating: {
    title: "React star rating component",
    use: ["to give a score, or show an average", "for products, places and reviews"],
    instead: [
      ["ask a question and why", "feedback-widget"],
      ["react with an emoji", "reactions"],
    ],
  },
  reactions: {
    title: "React emoji reactions like Slack",
    use: ["for a quick answer to a message or a post", "when a count says enough"],
    instead: [
      ["pick any emoji to type", "emoji-picker"],
      ["give a score", "rating"],
    ],
  },
  recap: {
    title: "React year in review, like Spotify Wrapped",
    use: [
      "to tell someone the story of their year, month or project",
      "for a moment people will want to share",
    ],
    instead: [
      ["step through ordinary slides", "carousel"],
      ["show figures to work with", "stat"],
    ],
  },
  resizable: {
    title: "React resizable panels",
    use: ["in editors and tools where people arrange their space", "for a list beside its details"],
    instead: [
      ["open something now and then", "sheet"],
      ["fold the navigation away", "sidebar"],
    ],
  },
  "rich-text-editor": {
    title: "React rich text editor with Markdown",
    use: ["for notes, posts and descriptions with formatting", "when people like to type Markdown"],
    instead: [
      ["write plain text", "textarea"],
      ["mention people in plain text", "mention-input"],
    ],
  },
  "scroll-area": {
    title: "React scroll area with custom scrollbars",
    use: [
      "for a box that scrolls inside a page, such as a menu or a panel",
      "when scrollbars should look the same everywhere",
    ],
    instead: [["scroll through thousands of rows", "virtual-list"]],
  },
  "scroll-reveal": {
    title: "React scroll reveal animations",
    use: ["on landing pages and stories", "for a few sections, not every paragraph"],
    instead: [
      ["animate only a heading", "text-effect"],
      ["animate a list as it changes", "list"],
    ],
  },
  "segmented-bar": {
    title: "React segmented bar for shares of a whole",
    use: [
      "to split one total into two to six shares",
      "where a donut chart would take too much room",
    ],
    instead: [
      ["show how far something has got", "progress"],
      ["rank many things", "bar-list"],
      ["show shares in groups", "treemap"],
    ],
  },
  select: {
    title: "React Select component",
    use: ["to choose one from a short, fixed list", "when there's no room to show every option"],
    instead: [
      ["search a long list", "combobox"],
      ["show two to five options at once", "radio-group"],
      ["choose several", "multi-select"],
      ["list actions", "dropdown-menu"],
      ["filter by several properties", "filter-bar"],
    ],
  },
  separator: {
    title: "React Separator (divider) component",
    use: [
      "between groups that space alone doesn't separate",
      "with a label, such as “or” between ways to sign in",
    ],
    instead: [["group content in a box", "card"]],
  },
  "settings-layout": {
    title: "React settings page layout",
    use: ["for a page of settings in several sections", "when changes are saved together"],
    instead: [
      ["ask for something new", "form"],
      ["change one thing", "dialog"],
    ],
  },
  "share-dialog": {
    title: "React share dialog with permissions",
    use: ["to invite people and choose what they can do", "when a link can be shared too"],
    instead: [
      ["only copy a link", "copy-button"],
      ["show who's here", "presence"],
    ],
  },
  sheet: {
    title: "React Sheet: side panel component",
    use: ["for details or a longer form beside the page", "for navigation on phones"],
    instead: [
      ["do a short task", "dialog"],
      ["open from the bottom of a phone", "drawer"],
      ["keep both sides open", "resizable"],
    ],
  },
  sidebar: {
    title: "React Sidebar navigation, collapsible",
    use: ["for the main navigation of an app", "when there are more than about five places to go"],
    instead: [
      ["head a website", "navigation-menu"],
      ["show details now and then", "sheet"],
    ],
  },
  "sign-in-form": {
    title: "React sign-in and sign-up form",
    use: [
      "for passwords, email codes, passkeys or other accounts",
      "when you have the server side and need the screen",
    ],
    instead: [
      ["build another kind of form", "form"],
      ["ask only for a code", "otp-input"],
    ],
  },
  "signature-pad": {
    title: "React signature pad",
    use: ["for agreements and deliveries", "when people can draw or type their name"],
    instead: [["agree to something simple", "checkbox"]],
  },
  skeleton: {
    title: "React skeleton loading placeholder",
    use: ["when you know the shape of what's loading", "to stop the page jumping when it arrives"],
    instead: [
      ["wait for something without a shape", "spinner"],
      ["show how far it has got", "progress"],
      ["say there's nothing", "empty"],
    ],
  },
  slider: {
    title: "React Slider and range slider",
    use: [
      "when roughly right is good enough, such as volume or price range",
      "when seeing the result live helps",
    ],
    instead: [
      ["enter an exact number", "number-input"],
      ["control sound", "fader"],
    ],
  },
  "sortable-list": {
    title: "React sortable list with drag and drop",
    use: ["when the order is people's to decide", "for a single list that isn't very long"],
    instead: [
      ["move things between columns", "kanban"],
      ["animate changes people don't make", "list"],
    ],
  },
  "source-cards": {
    title: "React citations and source cards for AI answers",
    use: ["to show where an AI's answer came from", "when people should be able to check it"],
    instead: [
      ["show the steps it took", "trace"],
      ["preview an ordinary link", "hover-card"],
    ],
  },
  sparkline: {
    title: "React sparkline chart",
    use: ["for a trend in a card or a table cell", "when the shape matters, not the exact values"],
    instead: [
      ["read values off axes", "chart"],
      ["have a number with it", "stat"],
    ],
  },
  "speed-dial": {
    title: "React speed dial floating action button",
    use: [
      "for two to five quick actions on a phone",
      "when they should be there wherever people scroll",
    ],
    instead: [
      ["offer one action", "button"],
      ["list many actions", "dropdown-menu"],
    ],
  },
  spinner: {
    title: "React loading spinner",
    use: ["for a short wait you can't measure", "when there's no shape to show in the meantime"],
    instead: [
      ["show that a button is working", "button"],
      ["hold the place of content", "skeleton"],
      ["show how far it has got", "progress"],
    ],
  },
  spreadsheet: {
    title: "React spreadsheet with formulas",
    use: [
      "for budgets, quotes and lists people edit cell by cell",
      "when they paste from Excel or work with formulas",
    ],
    instead: [
      ["search and sort records", "data-table"],
      ["only show figures", "table"],
    ],
  },
  stat: {
    title: "React stat card with trend and sparkline",
    use: [
      "for a dashboard's main numbers",
      "when people ask “is that good?”, and the trend answers",
    ],
    instead: [
      ["see the whole history", "chart"],
      ["show a reading in its range", "gauge"],
      ["animate only the number", "number-ticker"],
    ],
  },
  "step-sequencer": {
    title: "React step sequencer grid",
    use: ["for drum patterns and other loops", "for on and off times across a week"],
    instead: [
      ["plan real events", "event-calendar"],
      ["show steps to complete", "stepper"],
    ],
  },
  stepper: {
    title: "React Stepper for multi-step forms",
    use: ["for checkouts and setups with three to six steps", "when the order matters"],
    instead: [
      ["let people do them in any order", "onboarding-checklist"],
      ["show what already happened", "timeline"],
      ["show a percentage", "progress"],
    ],
  },
  switch: {
    title: "React Switch (toggle) component",
    use: ["for a setting that applies at once", "when it's plainly on or off"],
    instead: [
      ["choose before submitting a form", "checkbox"],
      ["press a button that stays down", "toggle"],
    ],
  },
  table: {
    title: "React Table component",
    use: ["for a small table people mostly read", "when you want to lay out the cells yourself"],
    instead: [
      ["search, filter and page through records", "data-table"],
      ["edit cells", "spreadsheet"],
      ["list rows that don't need columns", "item"],
    ],
  },
  tabs: {
    title: "React Tabs with animated indicator",
    use: ["for two to six views of the same thing", "when people look at one at a time"],
    instead: [
      ["stack sections that can all be open", "accordion"],
      ["change how one view looks", "toggle"],
      ["follow steps in order", "stepper"],
    ],
  },
  "tag-input": {
    title: "React tag input",
    use: [
      "for labels, topics or email addresses people make up",
      "when they paste several at once",
    ],
    instead: [
      ["choose only from a list", "multi-select"],
      ["only show labels", "badge"],
    ],
  },
  testimonials: {
    title: "React testimonials section",
    use: [
      "to share what customers say, with names and faces",
      "near a price or a sign-up, to reassure",
    ],
    instead: [
      ["show only their logos", "logo-cloud"],
      ["collect opinions", "feedback-widget"],
    ],
  },
  "text-effect": {
    title: "React text animations: rise, type and scramble",
    use: ["for a headline or a single line", "once on a page"],
    instead: [
      ["bring in whole sections", "scroll-reveal"],
      ["animate a number", "number-ticker"],
    ],
  },
  textarea: {
    title: "React Textarea that grows as you type",
    use: ["for more than a line of plain text", "in a Field, like an input"],
    instead: [
      ["format text", "rich-text-editor"],
      ["mention people", "mention-input"],
      ["write to an AI", "prompt-input"],
    ],
  },
  "time-picker": {
    title: "React time picker",
    use: [
      "for a time of day, such as an appointment",
      "when times go in steps, such as every 15 minutes",
    ],
    instead: [
      ["pick a day", "date-picker"],
      ["plan on a calendar", "event-calendar"],
    ],
  },
  timeline: {
    title: "React Timeline for activity and history",
    use: ["for what happened, in order", "for an order's journey or an activity feed"],
    instead: [
      ["guide people through steps", "stepper"],
      ["plan what's to come", "gantt"],
      ["show an AI agent's work", "trace"],
    ],
  },
  toast: {
    title: "React toast notifications",
    use: [
      "to confirm something that just happened: saved, sent, failed",
      "when nothing is lost if people miss it",
    ],
    instead: [
      ["keep a message until it's dealt with", "alert"],
      ["keep messages to read later", "notification-center"],
      ["ask for a decision", "alert-dialog"],
    ],
  },
  toggle: {
    title: "React toggle button and toggle group",
    use: [
      "for formatting and view buttons that stay pressed",
      "in a group, to choose one of a few views",
    ],
    instead: [
      ["change a setting", "switch"],
      ["choose in a form", "radio-group"],
      ["change what's on the page", "tabs"],
    ],
  },
  "token-usage": {
    title: "React token usage meter for AI chat",
    use: ["when a conversation can fill a model's memory", "to show what takes up the room"],
    instead: [
      ["show limits of a plan", "plan-limits"],
      ["show progress in general", "progress"],
    ],
  },
  tooltip: {
    title: "React Tooltip component",
    use: ["to name an icon button, with its shortcut", "for a few words nobody has to read"],
    instead: [
      ["hold something to press", "popover"],
      ["preview a link", "hover-card"],
      ["explain something in a form", "input"],
    ],
  },
  tour: {
    title: "React product tour with spotlight",
    use: [
      "to show new people around, or a new feature",
      "for three to five stops, and easy to leave",
    ],
    instead: [
      ["list what to do first", "onboarding-checklist"],
      ["explain a picture", "image-hotspots"],
      ["name one button", "tooltip"],
    ],
  },
  trace: {
    title: "React AI agent trace: steps and tool calls",
    use: ["to show what an agent did, as it happens", "when people want to check how it got there"],
    instead: [
      ["show the answer itself", "chat-thread"],
      ["show raw output", "log-viewer"],
      ["show ordinary events", "timeline"],
    ],
  },
  "tree-view": {
    title: "React tree view for files and folders",
    use: [
      "for files, categories and permissions inside one another",
      "when people open only the part they need",
    ],
    instead: [
      ["explore data", "json-viewer"],
      ["move around an app", "sidebar"],
      ["fold one section", "collapsible"],
    ],
  },
  treemap: {
    title: "React treemap chart",
    use: ["to show many shares at once, in groups", "when people zoom into a group"],
    instead: [
      ["show a few shares", "segmented-bar"],
      ["rank by size", "bar-list"],
    ],
  },
  "video-player": {
    title: "React video player with chapters and captions",
    use: ["for talks, lessons and product videos", "when people jump between chapters"],
    instead: [
      ["play only sound", "audio-player"],
      ["keep room for an embedded video", "aspect-ratio"],
    ],
  },
  "virtual-list": {
    title: "React virtual list for long lists",
    use: ["for thousands of rows in one scroll", "when a page slows down because of its list"],
    instead: [
      ["have columns, sorting and search", "data-table"],
      ["animate a short list", "list"],
    ],
  },
  "voice-input": {
    title: "React voice input with live waveform",
    use: [
      "when speaking is easier than typing",
      "for voice messages, or dictation with your own service",
    ],
    instead: [
      ["play a recording", "audio-player"],
      ["type to an AI", "prompt-input"],
    ],
  },
};
