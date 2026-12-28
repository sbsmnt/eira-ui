import { SiteHeader } from "~/app/_components/site-header";
import { pageMetadata } from "~/app/_lib/site";
import { breadcrumbs, StructuredData } from "~/app/_lib/structured-data";
import { ThemePlayground } from "./_components/theme-playground";

export const metadata = pageMetadata({
  title: "Theme playground — Eira",
  description:
    "Tune Eira's colour, shape and motion tokens, preview them on real components and export the CSS.",
  path: "/themes",
  image: "themes",
});

export default function ThemesPage() {
  return (
    <div className="min-h-dvh">
      <StructuredData things={[breadcrumbs({ name: "Theme playground", path: "/themes" })]} />
      <SiteHeader wide />
      <div className="mx-auto max-w-384 px-6 pt-10">
        <h1 className="text-3xl font-semibold tracking-tight">Theme playground</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Change the brand colour, corners and motion, see them on real components in light and dark
          mode, check contrast, then export the tokens. The URL keeps your settings so you can share
          or compare options.
        </p>
      </div>
      <ThemePlayground />
    </div>
  );
}
