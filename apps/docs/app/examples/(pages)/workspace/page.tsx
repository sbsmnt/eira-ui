import { pageMetadata } from "~/app/_lib/site";
import { WorkspaceLoader } from "./loader";

export const metadata = pageMetadata({
  title: "Project workspace example — Eira",
  description: "A team's board, timeline, brief and files, built from Eira's components.",
  path: "/examples/workspace",
  image: "examples",
});

export default function WorkspacePage() {
  return <WorkspaceLoader />;
}
