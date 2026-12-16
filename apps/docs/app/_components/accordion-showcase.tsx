"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@eira/ui/components/accordion";
import { Switch } from "@eira/ui/components/switch";
import { Bell, Lock, Palette } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const faqs = [
  {
    value: "install",
    question: "How do I add Eira to my app?",
    answer:
      "Register the @eira namespace in components.json, then add components with the shadcn CLI. The code lands in your project, so it's yours to change.",
  },
  {
    value: "motion",
    question: "Does it respect reduced motion?",
    answer:
      "Yes. Wrap your app in MotionConfig with reducedMotion set to user, and movement gives way to simple fades for people who turn animation off.",
  },
  {
    value: "theme",
    question: "Can I use my own colours?",
    answer:
      "Skip the Eira theme and components take on your app's own colour tokens. Or tune one in the theme playground and copy the CSS.",
  },
  {
    value: "frameworks",
    question: "Which frameworks does it support?",
    answer:
      "Anything that runs React 19 and Tailwind CSS 4: Next.js, Vite, Remix and others. Components that move are client components.",
  },
];

const settings = [
  {
    value: "notifications",
    label: "Notifications",
    icon: Bell,
    options: ["Email me about mentions", "Weekly summary", "Product news"],
  },
  {
    value: "privacy",
    label: "Privacy",
    icon: Lock,
    options: ["Show my profile in search", "Let teammates see when I'm online"],
  },
  {
    value: "appearance",
    label: "Appearance",
    icon: Palette,
    options: ["Reduce motion", "Compact lists"],
  },
];

export function AccordionShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="One at a time"
        description="Opening a question closes the last one. Panels unfold to their height while the text fades in; arrow keys move between questions."
      >
        <Accordion type="single" collapsible defaultValue="install">
          {faqs.map((faq) => (
            <AccordionItem key={faq.value} value={faq.value}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Demo>
      <Demo
        title="Several open"
        description="With type multiple, sections stay open until closed, so settings can be compared side by side."
      >
        <Accordion
          type="multiple"
          defaultValue={["notifications"]}
          className="rounded-lg border px-4"
        >
          {settings.map(({ value, label, icon: Icon, options }) => (
            <AccordionItem key={value} value={value}>
              <AccordionTrigger className="items-center">
                <span className="flex items-center gap-2.5">
                  <Icon className="size-4 text-muted-foreground" /> {label}
                </span>
              </AccordionTrigger>
              <AccordionContent className="grid gap-3 text-foreground">
                {options.map((option, index) => (
                  <label key={option} className="flex items-center justify-between gap-4">
                    {option}
                    <Switch defaultChecked={index === 0} />
                  </label>
                ))}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Demo>
    </div>
  );
}
