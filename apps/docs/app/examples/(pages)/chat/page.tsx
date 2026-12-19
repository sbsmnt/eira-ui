import { pageMetadata } from "~/app/_lib/site";
import { Chat } from "./chat";

export const metadata = pageMetadata({
  title: "AI chat example — Eira",
  description:
    "A travel assistant with streamed answers and sources, built from Eira's components.",
  path: "/examples/chat",
  image: "examples",
});

export default function ChatPage() {
  return <Chat />;
}
