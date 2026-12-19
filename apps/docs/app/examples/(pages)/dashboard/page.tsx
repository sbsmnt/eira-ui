import { pageMetadata } from "~/app/_lib/site";
import { Dashboard } from "./dashboard";

export const metadata = pageMetadata({
  title: "Dashboard example — Eira",
  description: "A coffee roaster's back office, built from Eira's components.",
  path: "/examples/dashboard",
  image: "examples",
});

export default function DashboardPage() {
  return <Dashboard />;
}
