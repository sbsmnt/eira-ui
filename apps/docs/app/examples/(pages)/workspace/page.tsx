import type { Metadata } from "next";
import { WorkspaceLoader } from "./loader";

export const metadata: Metadata = {
  title: "Project workspace example — Eira",
  description: "A team's board, timeline, brief and files, built from Eira's components.",
};

export default function WorkspacePage() {
  return <WorkspaceLoader />;
}
