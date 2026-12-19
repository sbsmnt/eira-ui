import { pageMetadata } from "~/app/_lib/site";
import { Landing } from "./landing";

export const metadata = pageMetadata({
  title: "Landing page example — Eira",
  description: "The home page of a made-up calendar app, built from Eira's components.",
  path: "/examples/landing",
  image: "examples",
});

export default function LandingPage() {
  return <Landing />;
}
