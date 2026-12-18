import type { Metadata } from "next";
import { Chat } from "./chat";

export const metadata: Metadata = {
  title: "AI chat example — Eira",
  description:
    "A travel assistant with streamed answers and sources, built from Eira's components.",
};

export default function ChatPage() {
  return <Chat />;
}
