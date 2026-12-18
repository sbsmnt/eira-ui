/**
 * The parts of components made of many pieces, for the Parts section of their docs page:
 * every export, what it's for and its own props. Keyed by slug; pages without an entry have
 * no Parts section. The build fails if an entry and the component's exports don't match.
 * Backticks in descriptions show as code.
 */
export type PartProp = {
  name: string;
  type: string;
  /** Written as code. Leave out when there's none. */
  default?: string;
  required?: boolean;
  description: string;
};

export type ComponentPart = {
  name: string;
  description: string;
  /** Its own props, or for a hook, what it returns. */
  props?: PartProp[];
};

export type PartGroup = { title: string; description?: string; parts: ComponentPart[] };

const delay = (seconds: string): PartProp => ({
  name: "delay",
  type: "number",
  default: seconds,
  description: "Seconds to wait after the slide appears.",
});

export const componentParts: Record<string, PartGroup[]> = {
  recap: [
    {
      title: "Structure",
      description: "Every recap needs these two: one `Recap`, with a `RecapSlide` for each slide.",
      parts: [
        {
          name: "Recap",
          description:
            "The player. It holds the slides, moves through them and draws the progress bar and buttons. Each direct child is one slide. Change its shape with `className`, such as `aspect-video max-w-3xl`.",
          props: [
            {
              name: "label",
              type: "string",
              required: true,
              description: "Names the recap for screen readers, such as “Your 2026 in books”.",
            },
            {
              name: "autoplay",
              type: "boolean",
              default: "true",
              description: "Moves on by itself. Always off with reduced motion.",
            },
            {
              name: "duration",
              type: "number",
              default: "6",
              description: "Seconds per slide, unless a slide sets its own.",
            },
            {
              name: "defaultIndex",
              type: "number",
              default: "0",
              description: "The slide to start on, counted from 0.",
            },
            {
              name: "index",
              type: "number",
              description: "The slide shown, to control it yourself with `onIndexChange`.",
            },
            {
              name: "onIndexChange",
              type: "(index: number) => void",
              description: "Called when the slide changes.",
            },
            {
              name: "onFinish",
              type: "() => void",
              description: "Called once the last slide has played to its end.",
            },
          ],
        },
        {
          name: "RecapSlide",
          description:
            "One full-bleed slide. Put any of the content parts inside, or your own markup. For your own colours, set `--recap-bg`, `--recap-ink`, `--recap-shape` and `--recap-accent` in `style`.",
          props: [
            {
              name: "tone",
              type: '"grape" | "coral" | "lime" | "sky" | "sun" | "ink"',
              default: '"ink"',
              description: "The slide's colours.",
            },
            {
              name: "pattern",
              type: '"rings" | "burst" | "tiles" | "bars" | "ribbons" | "none"',
              default: '"none"',
              description: "The moving pattern behind the content.",
            },
            {
              name: "transition",
              type: '"circle" | "wipe" | "push" | "zoom"',
              default: '"circle"',
              description: "How the slide covers the one before it.",
            },
            {
              name: "align",
              type: '"top" | "center" | "bottom"',
              default: '"center"',
              description: "Where the content sits.",
            },
            {
              name: "duration",
              type: "number",
              description: "Seconds before moving on. Defaults to the recap's.",
            },
          ],
        },
      ],
    },
    {
      title: "Text and numbers",
      description: "Sized to the recap's frame. Use `delay` to choose the order they appear in.",
      parts: [
        {
          name: "RecapEyebrow",
          description: "A small label above the headline.",
          props: [delay("0.4")],
        },
        {
          name: "RecapHeadline",
          description: "The big line. Its words rise into place one by one.",
          props: [
            {
              name: "children",
              type: "string",
              required: true,
              description: "Plain text only, as it's split into words.",
            },
            delay("0.45"),
          ],
        },
        {
          name: "RecapText",
          description: "A supporting line that fades up.",
          props: [delay("0.7")],
        },
        {
          name: "RecapNumber",
          description: "A very big number that counts up from zero.",
          props: [
            {
              name: "value",
              type: "number",
              required: true,
              description: "The number to land on.",
            },
            { name: "prefix", type: "string", description: "Text before it, such as “$”." },
            { name: "suffix", type: "string", description: "Text after it, such as “%”." },
            {
              name: "format",
              type: "Intl.NumberFormatOptions",
              description: "Decimals, currency or compact notation.",
            },
            {
              name: "locale",
              type: "string",
              default: '"en-US"',
              description: "The language the number is written in.",
            },
            delay("0.6"),
          ],
        },
      ],
    },
    {
      title: "Data",
      parts: [
        {
          name: "RecapRanking",
          description: "A top list, revealed from last place up to the winner.",
          props: [
            {
              name: "items",
              type: "{ label: string; value?: number; detail?: ReactNode }[]",
              required: true,
              description:
                "Best first. `value` sizes the bar behind the row; `detail` is shown in its place, such as “18 books”.",
            },
            delay("0.9"),
          ],
        },
        {
          name: "RecapChart",
          description:
            "A chart that draws itself, then lights up its biggest value. Use bars to compare amounts, a line or area for change over time, and a donut for shares of a whole.",
          props: [
            {
              name: "type",
              type: '"bar" | "line" | "area" | "donut"',
              default: '"bar"',
              description: "The kind of chart. A donut reads best with six slices or fewer.",
            },
            {
              name: "data",
              type: "{ label: string; value: number }[]",
              required: true,
              description:
                "One bar, point or slice each. Bars and lines show the first letter of each label; a donut shows them in full.",
            },
            {
              name: "formatValue",
              type: "(value: number) => string",
              default: "String",
              description: "Writes the biggest value, and a donut's key.",
            },
            delay("0.8"),
          ],
        },
        {
          name: "RecapCard",
          description: "The whole year on one card, to end on and to screenshot.",
          props: [
            {
              name: "title",
              type: "ReactNode",
              required: true,
              description: "The heading of the card.",
            },
            {
              name: "stats",
              type: "{ label: string; value: ReactNode }[]",
              required: true,
              description: "The figures, in two columns.",
            },
            {
              name: "footer",
              type: "ReactNode",
              description: "A line at the foot, such as your app's name.",
            },
            delay("0.5"),
          ],
        },
      ],
    },
    {
      title: "Your own controls",
      description: "Pressing a button or link inside a slide never changes the slide by itself.",
      parts: [
        {
          name: "RecapActions",
          description: "A row for buttons, such as Share and Play again.",
          props: [delay("1.3")],
        },
        {
          name: "RecapButton",
          description: "A button in the slide's own colours. Takes everything a `button` does.",
        },
        {
          name: "useRecap",
          description:
            "A hook with the player's state and controls. Call it in a component placed inside the recap. It returns:",
          props: [
            {
              name: "index",
              type: "number",
              description: "The slide showing, counted from 0.",
            },
            { name: "count", type: "number", description: "How many slides there are." },
            {
              name: "playing",
              type: "boolean",
              description: "Whether slides are moving on by themselves right now.",
            },
            {
              name: "paused",
              type: "boolean",
              description: "Whether it was paused with the button or `setPaused`.",
            },
            {
              name: "setPaused",
              type: "(paused: boolean) => void",
              description: "Pauses or plays.",
            },
            { name: "next", type: "() => void", description: "Goes to the next slide." },
            {
              name: "previous",
              type: "() => void",
              description: "Goes back one. On the first slide, plays it again.",
            },
            {
              name: "goTo",
              type: "(index: number) => void",
              description: "Goes to a slide, counted from 0.",
            },
            {
              name: "restart",
              type: "() => void",
              description: "Back to the first slide, playing.",
            },
          ],
        },
      ],
    },
  ],
};
