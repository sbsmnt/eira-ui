# Eira

A motion-first React design system. Components share one set of colour and motion tokens,
respect `prefers-reduced-motion`, and are distributed as a
[shadcn-compatible registry](https://ui.shadcn.com/docs/registry): you copy the source into
your app and own it.

> *Eira* (Portuguese): the flat stone floor where the harvest work gets done.

Source: [github.com/sbsmnt/eira-ui](https://github.com/sbsmnt/eira-ui)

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
  app/themes/           Theme playground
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
pnpm build            # registry + docs production build
```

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
       "@eira": "https://<docs-url>/r/{name}.json"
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

   Available: `button`, `field`, `input` (installs `field` too), `sidebar`, `motion`, `theme`,
   and animated icons as `icon-<name>` (for example `icon-bell`, `icon-trash-2`; each
   installs the `animated-icon` core into `components/ui/` and itself into `components/ui/icons/`).

Step 2 is optional. Every component depends on `@eira/theme`, so installing one adds the
tokens it needs (surface colours, motion) but **keeps the app's existing palette**. Without
step 2, Eira components take on the app's own colours.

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
