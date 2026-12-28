import { pageMetadata } from "~/app/_lib/site";
import { breadcrumbs, StructuredData } from "~/app/_lib/structured-data";
import { WorkspaceLoader } from "./loader";

export const metadata = pageMetadata({
  title: "Project workspace example — Eira",
  description: "A team's board, timeline, brief and files, built from Eira's components.",
  path: "/examples/workspace",
  image: "examples",
});

export default function WorkspacePage() {
  return (
    <>
      <StructuredData
        things={[
          breadcrumbs(
            { name: "Examples", path: "/examples" },
            { name: "Project workspace", path: "/examples/workspace" },
          ),
        ]}
      />
      <WorkspaceLoader />
    </>
  );
}
