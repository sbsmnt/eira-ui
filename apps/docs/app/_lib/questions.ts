import registry from "../../../../registry.json";

// Counted from the registry, so they stay right as components are added.
// The animated-icon core is support code for the icons, not a component of its own.
const uiItems = registry.items.filter((item) => item.type === "registry:ui");
export const iconCount = uiItems.filter((item) => item.name.startsWith("icon-")).length;
export const componentCount = uiItems.length - iconCount - 1;

/**
 * What people ask about Eira. Each answer starts with the answer, and makes sense by itself, as
 * search engines and AI assistants quote them that way. Backticks show as code.
 */
export const questions: {
  id: string;
  question: string;
  answer: string;
  more?: { href: string; label: string };
}[] = [
  {
    id: "what",
    question: "What is Eira?",
    answer: `Eira is a React design system with motion built in: ${componentCount} components and ${iconCount} animated icons, built on Radix primitives, Tailwind CSS v4 and Motion. You install the parts you need with the shadcn CLI, and their source code is copied into your project.`,
    more: { href: "/#components", label: "See every component" },
  },
  {
    id: "shadcn",
    question: "How is Eira different from shadcn/ui?",
    answer:
      "Eira installs the same way as shadcn/ui, but it adds designed motion to its components and covers more of an app, such as an event calendar, a Gantt chart, a rich text editor and AI chat. It's a separate project, and some names differ: a `Button`'s main variant is `primary`, not `default`.",
  },
  {
    id: "free",
    question: "Is Eira free, and can I use it in commercial work?",
    answer:
      "Yes. Eira is free under the MIT licence, which allows commercial use. The components become part of your own code, and you can change them as you like.",
  },
  {
    id: "need",
    question: "What do I need to use Eira?",
    answer:
      "You need a React 19 app with Tailwind CSS v4 that's set up with the shadcn CLI. It works with any framework the CLI supports, such as Next.js or Vite. Each component brings the other libraries it needs.",
    more: { href: "/#install", label: "How to install it" },
  },
  {
    id: "existing",
    question: "Can I add Eira to a project that already uses shadcn/ui?",
    answer:
      "Yes, but the two share file names. Installing `@eira/button` writes to `components/ui/button.tsx`, and the CLI asks before it replaces a file that's already there. Your colours stay as they are unless you install `@eira/theme`.",
  },
  {
    id: "colours",
    question: "Can I change the colours and the motion?",
    answer:
      "Yes. Colours, corners and motion all come from CSS variables, so one change reaches every component. The theme playground lets you tune them on real components, checks the contrast, and gives you the CSS to paste in.",
    more: { href: "/themes", label: "Open the theme playground" },
  },
  {
    id: "accessible",
    question: "Is Eira accessible?",
    answer:
      'Eira is built to be. Keyboard support, focus handling and ARIA come from Radix or are built into the component. For people who ask for less motion, animations are reduced once your app is wrapped in `<MotionConfig reducedMotion="user">`.',
  },
  {
    id: "update",
    question: "How do I update a component?",
    answer:
      "Run its install command again. The code is yours, so nothing changes by itself. Add `--diff` to see what would change first, as replacing the file also replaces your own edits to it.",
  },
  {
    id: "agents",
    question: "Does Eira work with AI coding agents?",
    answer:
      "Yes. Eira has a skill that teaches Claude Code, Cursor, Codex and other agents which component to choose and how to use it. The docs are also available as plain text, and shadcn's MCP server can search and install from Eira.",
    more: { href: "/ai", label: "Set up your agent" },
  },
  {
    id: "name",
    question: "What does the name Eira mean?",
    answer:
      "An eira is the flat stone floor where the harvest work gets done, in Portuguese. The stones in the logo are that floor.",
  },
];
