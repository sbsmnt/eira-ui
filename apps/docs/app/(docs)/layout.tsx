import { DocsMobileNav, DocsSidebar } from "~/app/_components/docs-sidebar";
import { SiteHeader } from "~/app/_components/site-header";

/** The home page and every component page share the header and sidebar, which stay mounted. */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <SiteHeader wide />
      <div className="mx-auto grid max-w-384 grid-cols-[minmax(0,1fr)] gap-10 px-6 lg:grid-cols-[auto_minmax(0,1fr)] xl:gap-14">
        <DocsSidebar />
        <main className="min-w-0 py-12 lg:px-8 lg:py-16">
          <DocsMobileNav />
          {children}
        </main>
      </div>
    </div>
  );
}
