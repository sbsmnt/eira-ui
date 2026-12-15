import { ButtonShowcase } from "~/app/_components/button-showcase";
import { ThemeToggle } from "~/app/_components/theme-toggle";

export default function Home() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-6">
          <span className="font-semibold tracking-tight">eira</span>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="text-sm font-medium text-primary">Design system · v0</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Components that feel alive.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Eira is a motion-first React design system. Every component shares one set of colour and
          motion tokens, respects reduced-motion settings, and installs into your app with the
          shadcn CLI.
        </p>
        <pre className="mt-8 overflow-x-auto rounded-lg border bg-muted px-4 py-3 font-mono text-sm">
          <code>pnpm dlx shadcn add &lt;docs-url&gt;/r/button.json</code>
        </pre>

        <h2 className="mt-16 text-2xl font-semibold tracking-tight">Button</h2>
        <div className="mt-6">
          <ButtonShowcase />
        </div>
      </main>
    </div>
  );
}
