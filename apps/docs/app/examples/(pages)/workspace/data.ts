import type { GanttColor } from "@eira/ui/components/gantt";
import type { Reaction } from "@eira/ui/components/reactions";

export const people = [
  {
    id: "nora",
    name: "Nora Lind",
    role: "Runs the project",
    about: "Keeps the list, and the peace.",
  },
  { id: "joao", name: "Joao Reis", role: "Films and guests", about: "Has seen all of them twice." },
  {
    id: "aisha",
    name: "Aisha Karim",
    role: "Design",
    about: "Posters, tickets and the big arrow signs.",
  },
  {
    id: "pavel",
    name: "Pavel Novak",
    role: "Sound and screen",
    about: "Owns more cables than shirts.",
  },
];

export const personOf = (id: string) => people.find((person) => person.id === id);

export const statuses = [
  { id: "todo", title: "To do", color: "var(--color-slate-400)" },
  { id: "doing", title: "Doing", color: "var(--color-blue-500)" },
  { id: "check", title: "To check", color: "var(--color-amber-500)" },
  { id: "done", title: "Done", color: "var(--color-emerald-500)" },
] as const;

export type Status = (typeof statuses)[number]["id"];

export const areas: { id: string; color: GanttColor; dot: string }[] = [
  { id: "Programme", color: "violet", dot: "bg-violet-500" },
  { id: "Place", color: "blue", dot: "bg-blue-500" },
  { id: "Public", color: "amber", dot: "bg-amber-500" },
];

export type Comment = { id: string; by: string; text: string; reactions: Reaction[] };

export type Task = {
  id: string;
  title: string;
  status: Status;
  area: string;
  people: string[];
  start: Date;
  end: Date;
  progress: number;
  after?: string[];
  milestone?: boolean;
  comments: Comment[];
};

/** A day counted from today, so the plan is always under way. */
export function day(offset: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
}

export const shortDate = (date: Date) =>
  date.toLocaleDateString("en", { month: "short", day: "numeric" });

type Row = [
  id: string,
  title: string,
  status: Status,
  area: string,
  people: string[],
  from: number,
  to: number,
  progress: number,
  after?: string[],
];

const rows: Row[] = [
  ["films", "Choose the six films", "done", "Programme", ["joao", "nora"], -16, -10, 100],
  ["rights", "Ask for the screening rights", "doing", "Programme", ["joao"], -9, 2, 70, ["films"]],
  ["guests", "Invite a guest for each night", "todo", "Programme", ["joao"], 3, 9, 0, ["rights"]],
  ["permit", "Get a permit for the harbour", "done", "Place", ["nora"], -15, -6, 100],
  ["screen", "Hire the screen and projector", "check", "Place", ["pavel"], -5, 1, 90, ["permit"]],
  ["chairs", "Borrow 200 chairs", "doing", "Place", ["pavel", "nora"], -2, 5, 35, ["permit"]],
  ["rain", "Write a plan for rain", "todo", "Place", ["nora"], 4, 7, 0],
  ["sound", "Test the sound at night", "todo", "Place", ["pavel"], 11, 12, 0, ["screen", "chairs"]],
  ["poster", "Draw the poster", "check", "Public", ["aisha"], -8, 0, 85, ["films"]],
  ["tickets", "Open the ticket page", "doing", "Public", ["aisha", "joao"], 1, 6, 20, ["poster"]],
  ["helpers", "Find twelve volunteers", "todo", "Public", ["nora", "aisha"], 5, 14, 0],
];

const said: Record<string, Comment[]> = {
  poster: [
    {
      id: "c1",
      by: "aisha",
      text: "Third version is in the files. The moon is bigger now.",
      reactions: [{ emoji: "🌙", count: 2, name: "crescent moon", people: ["Joao", "Nora"] }],
    },
    {
      id: "c2",
      by: "pavel",
      text: "Can the date be bigger too? I had to look for it.",
      reactions: [{ emoji: "👍", count: 1, name: "thumbs up", people: ["Nora"] }],
    },
  ],
  chairs: [
    {
      id: "c3",
      by: "pavel",
      text: "The school has 120. I'm asking the theatre for the rest.",
      reactions: [{ emoji: "🎉", count: 1, name: "party popper", people: ["Aisha"] }],
    },
  ],
};

export const startTasks = (): Task[] => [
  ...rows.map(([id, title, status, area, who, from, to, progress, after]) => ({
    id,
    title,
    status,
    area,
    people: who,
    start: day(from),
    end: day(to),
    progress,
    after,
    comments: said[id] ?? [],
  })),
  {
    id: "opening",
    title: "Opening night",
    status: "todo",
    area: "Public",
    people: people.map(({ id }) => id),
    start: day(17),
    end: day(17),
    progress: 0,
    after: ["sound", "tickets", "helpers"],
    milestone: true,
    comments: [],
  },
];

export const brief = `<h2>Six films, six nights, one harbour</h2><p>For one week in summer, we turn the old fish market into a cinema. It's <strong>free for anyone under 12</strong>, and cheap for everyone else.</p><h2>What matters most</h2><ul><li>You can hear every word from the last row</li><li>Nobody has to own a car to get there</li><li>The place is cleaner when we leave than when we came</li></ul><blockquote>If it rains, we move indoors. If it only drizzles, we hand out ponchos.</blockquote><h2>What we leave for next year</h2><p>Food stalls, a second screen, and Pavel's idea about the boat.</p>`;
