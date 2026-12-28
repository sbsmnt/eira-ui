import { pageMetadata } from "~/app/_lib/site";
import { breadcrumbs, StructuredData } from "~/app/_lib/structured-data";
import { Dashboard } from "./dashboard";

export const metadata = pageMetadata({
  title: "Dashboard example — Eira",
  description:
    "A coffee roaster's back office with sales charts, an orders table and a to-do list, built from Eira's React components.",
  path: "/examples/dashboard",
  image: "examples",
});

export default function DashboardPage() {
  return (
    <>
      <StructuredData
        things={[
          breadcrumbs(
            { name: "Examples", path: "/examples" },
            { name: "Dashboard", path: "/examples/dashboard" },
          ),
        ]}
      />
      <Dashboard />
    </>
  );
}
