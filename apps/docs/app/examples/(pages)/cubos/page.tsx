import { Saira } from "next/font/google";
import { pageMetadata } from "~/app/_lib/site";
import { breadcrumbs, StructuredData } from "~/app/_lib/structured-data";
import { Cubos } from "./cubos";

const saira = Saira({ subsets: ["latin"], axes: ["wdth"], variable: "--font-saira" });

export const metadata = pageMetadata({
  title: "Drum machine example — Eira",
  description:
    "A drum machine you can play, built from Eira's components with a look of its own: solid blocks, stepped corners and four sets of colours.",
  path: "/examples/cubos",
  image: "examples",
});

export default function CubosPage() {
  return (
    <div className={saira.variable}>
      <StructuredData
        things={[
          breadcrumbs(
            { name: "Examples", path: "/examples" },
            { name: "Drum machine", path: "/examples/cubos" },
          ),
        ]}
      />
      <Cubos />
    </div>
  );
}
