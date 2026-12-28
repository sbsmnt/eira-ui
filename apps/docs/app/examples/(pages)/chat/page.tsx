import { pageMetadata } from "~/app/_lib/site";
import { breadcrumbs, StructuredData } from "~/app/_lib/structured-data";
import { Chat } from "./chat";

export const metadata = pageMetadata({
  title: "AI chat example — Eira",
  description:
    "A travel assistant with streamed answers and sources, built from Eira's components.",
  path: "/examples/chat",
  image: "examples",
});

export default function ChatPage() {
  return (
    <>
      <StructuredData
        things={[
          breadcrumbs(
            { name: "Examples", path: "/examples" },
            { name: "AI chat", path: "/examples/chat" },
          ),
        ]}
      />
      <Chat />
    </>
  );
}
