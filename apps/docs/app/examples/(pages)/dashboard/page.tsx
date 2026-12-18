import type { Metadata } from "next";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = {
  title: "Dashboard example — Eira",
  description: "A coffee roaster's back office, built from Eira's components.",
};

export default function DashboardPage() {
  return <Dashboard />;
}
