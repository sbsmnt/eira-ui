<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img src=".github/assets/logo-light.svg" alt="Eira logo" width="72" height="72">
  </picture>
</p>

<h1 align="center">Eira</h1>

<p align="center">
  <strong>React components that move with intent.</strong><br>
  A motion-first design system you install with the shadcn CLI and own outright.
</p>

<p align="center">
  <a href="https://eira-ui.com/">eira-ui.com</a>
</p>

---

Eira is 152 components and 454 animated icons built on Radix primitives, Tailwind CSS v4 and
Motion. Every interaction is designed, not just styled: menus spring open and a highlight
slides between items, dialogs pulse when a choice is required, fields shake once when they
turn invalid, sorted table rows glide into place, and an AI agent's steps stream into a
trace as it works.

- **One set of tokens.** Colour, radius and motion all come from CSS variables, so a theme
  changes the palette, the corners and the feel of every animation at once.
- **Accessible by default.** Keyboard support, focus management and ARIA come from Radix or are
  built in, and every animation respects `prefers-reduced-motion`.
- **Yours to change.** Components ship as source through a
  [shadcn-compatible registry](https://ui.shadcn.com/docs/registry). They land in your
  `components/ui/` folder, not in `node_modules`.
- **Full example pages.** A dashboard, a landing page, an AI chat, a project workspace and
  a playable drum machine, to see the components working together.
- **A theme playground.** Tune hue, contrast, radius and spring feel against real components
  in light and dark mode, with WCAG contrast checks, then export the result.

> *Eira* (Portuguese): the flat stone floor where the harvest work gets done.

## Stack

React 19 · Tailwind CSS v4 · Motion · Radix primitives · `cva` · Next.js 16 (docs) ·
Vitest + Testing Library · Biome · pnpm + Turborepo

## Layout

```
packages/ui/          Component source (what the registry ships)
  src/styles/eira.css   Colour, radius and motion tokens; source of the @eira/theme item
  src/lib/motion.ts     Motion tokens: durations, easings, springs, presets
  src/lib/utils.ts      cn() class merging
  src/theme/            Theme generator, presets and WCAG contrast helpers
  src/components/ui/    Components + tests (same layout as a shadcn app)
apps/docs/            Docs and showcase site (Next.js)
  app/examples/         Full pages made with the components
  app/themes/           Theme playground
skills/eira/          Skill for coding agents; ships as @eira/skill
registry.json         shadcn registry definition → apps/docs/public/r/*.json
scripts/build-theme.mjs  Generates the `theme` item in registry.json from eira.css
```

Component source imports `@/lib/...`, the same aliases a shadcn app uses, so files ship
through the registry unchanged. The docs app maps `@/*` to `packages/ui/src/*`.

## Commands

```bash
pnpm install
pnpm dev              # docs site on http://localhost:3000
pnpm test             # registry check + Vitest
pnpm typecheck
pnpm lint             # Biome
pnpm registry:build   # regenerates the theme item, writes apps/docs/public/r/*.json
pnpm registry:check   # fails if registry.json is out of date with eira.css
pnpm test:install     # installs it all into new apps with the shadcn CLI (run registry:build first)
pnpm build            # registry + docs production build
```

## The site's address

The docs live at https://eira-ui.com. Set `SITE_URL` to that when building them for real. The install
steps, `llms.txt`, sitemap, canonical links and share images all use it. Without it the site works, but
tells search engines not to list it.

For a test address, set `SITE_HIDDEN=1` as well. Everything works as usual, link previews and agents
included, but search engines are asked not to list it. Remove it for the real address, and redirect
the old one, as projects that installed from it have it in their `components.json`.

### On simple web hosting

```bash
SITE_URL=https://eira-ui.com pnpm build:static
```

This builds the docs as plain files, so the server doesn't need Node. Unzip `dist/eira-docs.zip` into
the folder the address points to, `.htaccess` included. Empty the folder first when updating.

## Theme playground

`pnpm dev`, then open `/themes`. Tune brand hue, colourfulness, primary lightness, neutral
tint, corner radius, motion speed and spring feel, and see them on real components in light
and dark mode side by side. It also shows WCAG contrast for every text/background pair,
marks colours outside sRGB, and can simulate reduced motion. Settings live in the URL, so
options can be bookmarked and compared.

To ship a theme, export the CSS and paste it over the `:root` and `.dark` blocks in
`eira.css`, set `defaultThemeConfig` in `src/theme/generate.ts` to the exported config (a
test checks the two match), then run `pnpm registry:build`.

## Installing in another app

Eira installs into any Tailwind v4 app that uses the shadcn CLI (`pnpm dlx shadcn init`).

1. Register the `@eira` namespace in `components.json`:

   ```json
   {
     "registries": {
       "@eira": "https://eira-ui.com/r/{name}.json"
     }
   }
   ```

2. Apply the Eira theme (colour palette, radius and motion tokens). This overwrites the
   app's existing colour variables:

   ```bash
   pnpm dlx shadcn add @eira/theme
   ```

3. Add components:

   ```bash
   pnpm dlx shadcn add @eira/button @eira/input
   ```

   Every component has an item named after its file, such as `accordion`, `date-picker` or
   `recap`. The docs home page lists them all, and each component's page has its install
   command. Dependencies come along automatically (`input` installs `field`, for example).

   Animated icons are `icon-<name>` (for example `icon-bell`, `icon-trash-2`; each
   installs the `animated-icon` core into `components/ui/` and itself into `components/ui/icons/`).

It works in projects set up with Radix or with Base UI, which is the CLI's default. Eira's own components
always use Radix. In what the CLI installs, `asChild` is written as `{...{ asChild: true }}`, which stops
the CLI from rewriting it for Base UI (see `scripts/protect-as-child.mjs`).

Step 2 is optional. Every component depends on `@eira/theme`, so installing one adds the
tokens it needs (surface colours, motion) but **keeps the app's existing palette**. Without
step 2, Eira components take on the app's own colours.

## For coding agents

`@eira/skill` teaches Claude Code and other agents to build with Eira: which component to choose,
the rules for colour, motion and forms, and recipes for common screens.

```bash
pnpm dlx shadcn add @eira/skill
```

It lands in `.claude/skills/eira/`, and Claude Code picks it up by itself. For an agent that looks
elsewhere, copy the folder there or point to its `SKILL.md`.

The docs site explains this at `/ai`. It also serves `/llms.txt`, and any component's page as
Markdown: add `.md` to its address.

The source is in `skills/eira/`. `pnpm registry:build` regenerates its component list, and
`pnpm registry:check` fails if that's out of date or the skill names a component, part or registry
item that doesn't exist.

## Motion principles

- **Tokens, not magic numbers.** CSS uses `--duration-*` and `--ease-*` variables
  (`duration-(--duration-fast) ease-(--ease-spring)`; spring curves are approximated with
  CSS `linear()`). JS uses the matching `duration`, `ease` and `spring` presets.
- **CSS first.** Hover, press and colour changes are CSS transitions; Motion handles
  enter/exit, layout and gestures.
- **Reduced motion is the default contract.** Durations collapse to 0 under
  `prefers-reduced-motion`, and apps wrap in `<MotionConfig reducedMotion="user">`.
- **Icons answer the hover.** Lucide icons inside a button, link or menu item move when it is
  hovered or keyboard-focused, with a motion picked from the icon's name: arrows nudge,
  gears turn, bells and bins wiggle, anything else pops. Set
  `data-icon-motion="pop|nudge-right|nudge-left|nudge-up|nudge-down|nudge-up-right|turn|turn-back|wiggle|none"`
  on the icon or an element around it to change it. Other SVGs move only with that attribute.
  It's plain CSS in `eira.css`, so it ships with `@eira/theme`.
- **Animated icons go further.** `@eira/icon-*` are Lucide icons rebuilt with Motion so
  their parts move (a bell that swings, a lid that lifts, strokes that draw). Import them in
  place of `lucide-react`'s and the JSX stays the same; pick an `animation`, `loop` it, or play
  it on `tap`, in `view` or from app state with `animate`. The shapes are Lucide's (ISC).

## Licence

[MIT](LICENSE) © 2026 Tiago Eira. Use it in personal and commercial projects, and change it as
you like.

The animated icons' shapes come from [Lucide](https://lucide.dev) (ISC, and MIT for those from
Feather), and the Emoji Picker's list from Unicode (Unicode License). Their notices are in
[THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
