import type { Metadata } from "next";
import { Landing } from "./landing";

export const metadata: Metadata = {
  title: "Landing page example — Eira",
  description: "The home page of a made-up calendar app, built from Eira's components.",
};

export default function LandingPage() {
  return <Landing />;
}
