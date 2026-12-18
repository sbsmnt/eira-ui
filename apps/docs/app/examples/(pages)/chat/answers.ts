import type { AiModel } from "@eira/ui/components/model-selector";
import type { Source } from "@eira/ui/components/source-cards";

/** Everything here is written in advance. Nothing is sent anywhere. */

export type Answer = { text: string; sources?: Source[]; plan?: boolean };

const portoSources: Source[] = [
  {
    title: "Crossing the Dom Luís I bridge on foot",
    url: "https://guide.example/porto/bridge",
    description: "Both decks are open to walkers.",
    quote: "The upper deck has the view, the lower deck has the cafés.",
  },
  {
    title: "Port lodges, and when to visit them",
    url: "https://cellars.example/visits",
    description: "Most need a booking at weekends.",
    quote: "Mornings are quieter, and the light on the river is better.",
  },
  {
    title: "The old tram to the sea",
    url: "https://trams.example/line-1",
    description: "It follows the river to Foz.",
    quote: "Sit on the left on the way out.",
  },
];

const porto: Answer = {
  plan: true,
  sources: portoSources,
  text: `Two days is enough to fall for Porto, as long as you **walk more than you plan**.

**Saturday** is for the river. Start high in the old town, cross the upper deck of the bridge [1], and be at a port lodge before noon, while it's still quiet [2].

**Sunday** is for the sea. Take the old tram along the river to Foz [3], have lunch by the water and walk back as far as your legs allow.

A few things worth knowing:

- Bring shoes with grip. The streets are steep, and the stones get slippery.
- Book the lodge and one dinner. Leave the rest open.
- It can rain at any time. A café is never far.

I've put it all in a plan you can keep.`,
};

const packing: Answer = {
  text: `For a long weekend, everything should fit in **one bag** under the seat:

1. Three tops, one warm layer and a light rain jacket.
2. Shoes you've already walked in, and nothing else for your feet.
3. A small bag for the day, with a bottle and a charger.

> If you're unsure about something, leave it at home. You can buy a toothbrush anywhere.

Tell me where you're going, and I'll change the list to match the weather.`,
};

const train: Answer = {
  text: `It depends on what the journey is *for*.

- **Take the train** if it's under five hours. You arrive in the middle of the city, and the time is yours.
- **Fly** if it's much longer, or if there's a change late in the day.
- **Split it** if you can: the train there, while you're fresh, and the plane back.

Count from door to door. A one-hour flight is often four hours of your day.`,
};

export const suggestions = [
  { prompt: "Plan a weekend in Porto", hint: "With sources, and a plan to keep", answer: porto },
  { prompt: "What should I pack for three days?", hint: "A short list", answer: packing },
  { prompt: "Should I fly or take the train?", hint: "It depends", answer: train },
];

/** For anything that isn't one of the suggestions. */
export function answerTo(prompt: string): Answer {
  return (
    suggestions.find((each) => each.prompt === prompt)?.answer ?? {
      text: `I'd love to help with that, but this is an example, so I only know a few answers by heart. Try one of these:

${suggestions.map((each) => `- ${each.prompt}`).join("\n")}`,
    }
  );
}

export const models: AiModel[] = [
  {
    id: "compass-large",
    name: "Compass Large",
    description: "Long trips with many stops",
    contextWindow: 200_000,
    price: { input: 4, output: 20 },
    features: ["Images", "Files", "Tools"],
  },
  {
    id: "compass-small",
    name: "Compass Small",
    description: "Quick questions",
    badge: "Fast",
    contextWindow: 100_000,
    price: { input: 0.4, output: 1.6 },
    features: ["Tools"],
  },
];
