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
  src/styles/eira.css   Colour, radius and motion tokens (Tailwind v4 @theme)
  src/lib/motion.ts     Motion tokens: durations, easings, springs, presets
  src/lib/utils.ts      cn() class merging
  src/components/       Components + tests
apps/docs/            Docs and showcase site (Next.js)
registry.json         shadcn registry definition → apps/docs/public/r/*.json
```

Component source imports `@/lib/...`, the same aliases a shadcn app uses, so files ship
through the registry unchanged. The docs app maps `@/*` to `packages/ui/src/*`.

## Commands

```bash
pnpm install
pnpm dev              # docs site on http://localhost:3000
pnpm test             # Vitest
pnpm typecheck
pnpm lint             # Biome
pnpm registry:build   # writes apps/docs/public/r/*.json
pnpm build            # registry + docs production build
```

## Installing a component in another app

With the docs site deployed:

```bash
pnpm dlx shadcn add https://<docs-url>/r/button.json
```

## Motion principles

- **Tokens, not magic numbers.** CSS uses `--duration-*` and `ease-spring`/`ease-bounce`
  (spring curves approximated with CSS `linear()`); JS uses the matching `spring.*` presets.
- **CSS first.** Hover, press and colour changes are CSS transitions; Motion handles
  enter/exit, layout and gestures.
- **Reduced motion is the default contract.** Durations collapse to 0 under
  `prefers-reduced-motion`, and apps wrap in `<MotionConfig reducedMotion="user">`.
