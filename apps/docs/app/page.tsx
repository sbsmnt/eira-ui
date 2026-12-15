import Link from "next/link";
import { ButtonShowcase } from "~/app/_components/button-showcase";
import { SiteHeader } from "~/app/_components/site-header";

function Code({ children }: { children: string }) {
  return (
    <pre className="mt-2 overflow-x-auto rounded-lg border bg-muted px-4 py-3 font-mono text-sm text-foreground">
      <code>{children}</code>
    </pre>
  );
}

export default function Home() {
  return (
    <div className="min-h-dvh">
      <SiteHeader />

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
        <p className="mt-4 text-sm">
          <Link
            href="/themes"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Try the theme playground →
          </Link>
        </p>

        <h2 className="mt-16 text-2xl font-semibold tracking-tight">Install</h2>
        <ol className="mt-6 grid gap-6 text-sm">
          <li>
            <p className="text-muted-foreground">
              1. In an app set up with the shadcn CLI, register the <code>@eira</code> namespace in{" "}
              <code>components.json</code>:
            </p>
            <Code>{`"registries": {\n  "@eira": "https://<docs-url>/r/{name}.json"\n}`}</Code>
          </li>
          <li>
            <p className="text-muted-foreground">
              2. Apply the Eira theme. This replaces the app's colour palette and adds the radius
              and motion tokens:
            </p>
            <Code>pnpm dlx shadcn add @eira/theme</Code>
          </li>
          <li>
            <p className="text-muted-foreground">
              3. Add components. Skip step 2 and they take on your app's own colours instead.
            </p>
            <Code>pnpm dlx shadcn add @eira/button</Code>
          </li>
        </ol>

        <h2 className="mt-16 text-2xl font-semibold tracking-tight">Button</h2>
        <div className="mt-6">
          <ButtonShowcase />
        </div>
      </main>
    </div>
  );
}
