"use client";

import {
  type Artifact,
  ArtifactCard,
  ArtifactMain,
  ArtifactPanel,
  ArtifactWorkspace,
} from "@eira/ui/components/artifact-panel";
import { Button } from "@eira/ui/components/button";
import {
  ChatAction,
  ChatMarkdown,
  ChatMessage,
  ChatMessageActions,
  ChatMessageContent,
  ChatThread,
  useChatThread,
} from "@eira/ui/components/chat-thread";
import { CopyButton } from "@eira/ui/components/copy-button";
import { ModelSelector } from "@eira/ui/components/model-selector";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@eira/ui/components/prompt-input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@eira/ui/components/sheet";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@eira/ui/components/sidebar";
import { SourceCards, SourceCitation, Sources } from "@eira/ui/components/source-cards";
import { TextEffect } from "@eira/ui/components/text-effect";
import { TokenUsage } from "@eira/ui/components/token-usage";
import { Compass, Map as MapIcon, Menu, RotateCcw, SquarePen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { type Answer, answerTo, models, suggestions } from "./answers";
import { Plan } from "./plan";

type Turn = { id: number; prompt: string; answer: Answer; stopped?: number };
type Conversation = { id: number; title: string; turns: Turn[] };

const planArtifact: Artifact = {
  id: "plan",
  title: "A weekend in Porto",
  description: "Document",
  icon: <MapIcon />,
  versions: [{ preview: <Plan /> }],
};

const first: Conversation[] = [
  { id: 1, title: "New chat", turns: [] },
  ...suggestions.slice(1).map(({ prompt, answer }, at) => ({
    id: at + 2,
    title: prompt,
    turns: [{ id: (at + 2) * 100, prompt, answer }],
  })),
];

/** Scrolls down when a question is sent, even if you were reading further up. */
function FollowQuestions({ count }: { count: number }) {
  const { scrollToBottom } = useChatThread();
  const previous = useRef(count);
  useEffect(() => {
    if (count > previous.current) scrollToBottom();
    previous.current = count;
  }, [count, scrollToBottom]);
  return null;
}

function Face() {
  return (
    <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
      <Compass className="size-4.5" aria-hidden="true" />
    </span>
  );
}

function History({
  chats,
  current,
  onOpen,
  onNew,
}: {
  chats: Conversation[];
  current: number;
  onOpen: (id: number) => void;
  onNew: () => void;
}) {
  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2.5 p-1.5">
          <Face />
          <span className="font-semibold">Wayfarer</span>
        </div>
        <Button variant="outline" className="mt-2 w-full justify-start" onClick={onNew}>
          <SquarePen /> New chat
        </Button>
      </SidebarHeader>
      <SidebarContent aria-label="Chats">
        <SidebarGroup>
          <SidebarGroupLabel>Chats</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {chats.map(({ id, title }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton isActive={id === current} onClick={() => onOpen(id)}>
                    <span className="truncate">{title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </>
  );
}

function AssistantMessage({
  turn,
  shown,
  onRetry,
}: {
  turn: Turn;
  /** How much of the answer has arrived, while it's still arriving. */
  shown: number | null;
  onRetry?: () => void;
}) {
  const { sources, plan } = turn.answer;
  const streaming = shown !== null;
  const text = turn.answer.text.slice(0, shown ?? turn.stopped);
  const whole = !streaming && turn.stopped === undefined;
  const answer = (
    <>
      <ChatMarkdown
        streaming={streaming}
        sources={sources}
        renderCitation={({ number }) => <SourceCitation source={number} />}
      >
        {text}
      </ChatMarkdown>
      {whole && plan && <ArtifactCard artifact="plan" />}
      {whole && sources && <SourceCards />}
    </>
  );
  return (
    <ChatMessage from="assistant" avatar={<Face />}>
      {sources ? <Sources sources={sources}>{answer}</Sources> : answer}
      {!streaming && (
        <ChatMessageActions reveal={false}>
          <CopyButton value={text} label="Copy answer" />
          {onRetry && (
            <ChatAction label="Try again" onClick={onRetry}>
              <RotateCcw />
            </ChatAction>
          )}
        </ChatMessageActions>
      )}
    </ChatMessage>
  );
}

/** Roughly four characters to a token, after the assistant's own instructions. */
const tokens = (turns: Turn[]) =>
  6_200 +
  Math.round(
    turns.reduce((sum, { prompt, answer }) => sum + prompt.length + answer.text.length, 0) / 4,
  );

export function Chat() {
  const [chats, setChats] = useState(first);
  const [current, setCurrent] = useState(1);
  const [text, setText] = useState("");
  const [model, setModel] = useState("compass-large");
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [arriving, setArriving] = useState<{ turn: number; shown: number } | null>(null);
  const nextId = useRef(1000);

  const chat = chats.find(({ id }) => id === current) ?? (chats[0] as Conversation);
  const limit = models.find(({ id }) => id === model)?.contextWindow ?? 100_000;

  const setTurns = (change: (turns: Turn[]) => Turn[]) =>
    setChats((all) =>
      all.map((each) => (each.id === chat.id ? { ...each, turns: change(each.turns) } : each)),
    );

  // Lets the answer in a few letters at a time, the way a model would send it.
  const writing = arriving && chat.turns.find(({ id }) => id === arriving.turn);
  useEffect(() => {
    if (!arriving || !writing) return;
    const timer = setTimeout(
      () => {
        if (arriving.shown < writing.answer.text.length) {
          setArriving({ ...arriving, shown: arriving.shown + 4 });
          return;
        }
        setArriving(null);
        // Beside the chat there's room to show it straight away. On a phone it would cover it.
        if (writing.answer.plan && window.innerWidth >= 1024) setOpen("plan");
      },
      arriving.shown === 0 ? 500 : 18,
    );
    return () => clearTimeout(timer);
  }, [arriving, writing]);

  const stop = () => {
    if (!arriving) return;
    const { turn, shown } = arriving;
    setTurns((turns) =>
      turns.map((each) => (each.id === turn ? { ...each, stopped: shown } : each)),
    );
    setArriving(null);
  };

  const ask = (prompt: string) => {
    const id = nextId.current++;
    setText("");
    setChats((all) =>
      all.map((each) =>
        each.id === chat.id
          ? {
              ...each,
              title: each.turns.length === 0 ? prompt : each.title,
              turns: [...each.turns, { id, prompt, answer: answerTo(prompt) }],
            }
          : each,
      ),
    );
    setArriving({ turn: id, shown: 0 });
  };

  const retry = (turn: Turn) => {
    setTurns((turns) =>
      turns.map((each) => (each.id === turn.id ? { ...each, stopped: undefined } : each)),
    );
    setArriving({ turn: turn.id, shown: 0 });
  };

  const show = (id: number) => {
    stop();
    setOpen(null);
    setMenu(false);
    setCurrent(id);
  };

  const startNew = () => {
    // One empty chat is enough.
    const empty = chats.find(({ turns }) => turns.length === 0);
    if (empty) return show(empty.id);
    const id = nextId.current++;
    setChats((all) => [{ id, title: "New chat", turns: [] }, ...all]);
    show(id);
  };

  const history = <History chats={chats} current={chat.id} onOpen={show} onNew={startNew} />;

  const composer = (
    <PromptInput
      value={text}
      onValueChange={setText}
      onSubmit={ask}
      status={arriving ? "streaming" : "idle"}
      onStop={stop}
    >
      <PromptInputTextarea placeholder="Where to next?" aria-label="Your question" />
      <PromptInputToolbar>
        <ModelSelector models={models} value={model} onValueChange={setModel} />
        {chat.turns.length > 0 && <TokenUsage max={limit} used={tokens(chat.turns)} />}
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );

  return (
    <SidebarProvider>
      <div className="flex h-[calc(100dvh-var(--strip))] bg-background">
        <Sidebar width="16rem" aria-label="Chats" className="hidden border-r bg-surface md:flex">
          {history}
        </Sidebar>
        <ArtifactWorkspace
          artifacts={[planArtifact]}
          active={open}
          onActiveChange={setOpen}
          defaultSize={48}
          className="min-w-0 flex-1"
        >
          <ArtifactMain className="flex h-full flex-col">
            <header className="flex h-14 shrink-0 items-center gap-2 px-3">
              <span className="hidden md:block">
                <SidebarTrigger />
              </span>
              <Sheet side="left" open={menu} onOpenChange={setMenu}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Chats" className="md:hidden">
                    <Menu />
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader className="sr-only">
                    <SheetTitle>Chats</SheetTitle>
                    <SheetDescription>Open a chat or start a new one.</SheetDescription>
                  </SheetHeader>
                  <div className="flex min-h-0 flex-1 flex-col p-3">{history}</div>
                </SheetContent>
              </Sheet>
              <h1 className="truncate text-sm font-medium">{chat.title}</h1>
            </header>

            {chat.turns.length === 0 ? (
              <main className="mx-auto grid w-full max-w-2xl flex-1 content-center gap-8 overflow-y-auto px-4 pb-16">
                <TextEffect
                  as="h2"
                  trigger="mount"
                  className="text-center text-3xl font-semibold tracking-tight"
                >
                  Where would you like to go?
                </TextEffect>
                {composer}
                <ul className="grid gap-2 sm:grid-cols-3">
                  {suggestions.map(({ prompt, hint }) => (
                    <li key={prompt}>
                      <button
                        type="button"
                        onClick={() => ask(prompt)}
                        className="grid h-full w-full cursor-pointer content-start gap-1 rounded-xl border bg-surface p-4 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="font-medium">{prompt}</span>
                        <span className="text-muted-foreground">{hint}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </main>
            ) : (
              <main className="flex min-h-0 flex-1 flex-col">
                <ChatThread key={chat.id} busy={arriving !== null} className="min-h-0 flex-1">
                  <FollowQuestions count={chat.turns.length} />
                  {chat.turns.map((turn) => (
                    <div key={turn.id} className="grid grid-cols-[minmax(0,1fr)] gap-6">
                      <ChatMessage from="user">
                        <ChatMessageContent>{turn.prompt}</ChatMessageContent>
                      </ChatMessage>
                      <AssistantMessage
                        turn={turn}
                        shown={arriving?.turn === turn.id ? arriving.shown : null}
                        onRetry={arriving ? undefined : () => retry(turn)}
                      />
                    </div>
                  ))}
                </ChatThread>
                <div className="mx-auto w-full max-w-3xl px-4 pb-3">
                  {composer}
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    An example made with Eira. The answers are written in advance.
                  </p>
                </div>
              </main>
            )}
          </ArtifactMain>
          <ArtifactPanel />
        </ArtifactWorkspace>
      </div>
    </SidebarProvider>
  );
}
