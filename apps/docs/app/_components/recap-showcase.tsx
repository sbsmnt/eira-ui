"use client";

import {
  Recap,
  RecapActions,
  RecapButton,
  RecapCard,
  RecapChart,
  RecapEyebrow,
  RecapHeadline,
  RecapNumber,
  RecapRanking,
  RecapSlide,
  RecapText,
  useRecap,
} from "@eira/ui/components/recap";
import { RotateCcw } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const genres = [
  { label: "Science fiction", value: 18 },
  { label: "Travel writing", value: 11 },
  { label: "Essays", value: 8 },
  { label: "Poetry", value: 6 },
  { label: "Cookbooks", value: 4 },
];

const months = [
  { label: "January", value: 620 },
  { label: "February", value: 540 },
  { label: "March", value: 890 },
  { label: "April", value: 760 },
  { label: "May", value: 980 },
  { label: "June", value: 1120 },
  { label: "July", value: 1640 },
  { label: "August", value: 2310 },
  { label: "September", value: 1080 },
  { label: "October", value: 940 },
  { label: "November", value: 870 },
  { label: "December", value: 730 },
];

function PlayAgain() {
  const { restart } = useRecap();
  return (
    <RecapButton onClick={restart}>
      <RotateCcw aria-hidden="true" />
      Play again
    </RecapButton>
  );
}

function YearInBooks() {
  return (
    <Recap label="Your 2026 in books">
      <RecapSlide tone="grape" pattern="rings" align="top">
        <RecapEyebrow>Your 2026 in books</RecapEyebrow>
        <RecapHeadline className="text-[19cqmin]">That was quite a chapter</RecapHeadline>
        <RecapText>47 books, and a few very late nights. Let's look back.</RecapText>
      </RecapSlide>
      <RecapSlide tone="coral" pattern="burst">
        <RecapText delay={0.5}>This year you turned</RecapText>
        <RecapNumber value={12480} />
        <RecapHeadline delay={2.5}>pages.</RecapHeadline>
        <RecapText delay={3}>Laid end to end, they'd reach 2.6 km.</RecapText>
      </RecapSlide>
      <RecapSlide tone="sun" transition="wipe" duration={8}>
        <RecapHeadline>You kept coming back to these</RecapHeadline>
        <RecapRanking items={genres} />
      </RecapSlide>
      <RecapSlide tone="sky" transition="push" duration={7}>
        <RecapHeadline>August was all yours</RecapHeadline>
        <RecapChart data={months} formatValue={(value) => value.toLocaleString("en-US")} />
        <RecapText delay={2.4}>Pages a month. Nothing else came close.</RecapText>
      </RecapSlide>
      <RecapSlide tone="lime" pattern="ribbons" align="top">
        <RecapText delay={0.5}>All of which makes you</RecapText>
        <RecapHeadline delay={1.5} className="text-[20cqmin]">
          The night owl
        </RecapHeadline>
        <RecapText delay={2.4}>Seven in ten of your chapters ended after 11 pm.</RecapText>
      </RecapSlide>
      <RecapSlide tone="ink" pattern="tiles" transition="zoom" duration={10}>
        <RecapCard
          title="2026 in books"
          stats={[
            { label: "Books", value: "47" },
            { label: "Pages", value: "12,480" },
            { label: "Top genre", value: "Science fiction" },
            { label: "Best month", value: "August" },
            { label: "Longest streak", value: "63 days" },
            { label: "Type", value: "Night owl" },
          ]}
          footer="Made with Eira"
        />
        <RecapActions>
          <PlayAgain />
        </RecapActions>
      </RecapSlide>
    </Recap>
  );
}

function TeamYear() {
  return (
    <Recap
      label="The team's year"
      autoplay={false}
      className="aspect-square max-w-3xl sm:aspect-video"
    >
      <RecapSlide tone="lime" pattern="bars">
        <RecapEyebrow>The team's year</RecapEyebrow>
        <RecapHeadline>We shipped a lot of small things</RecapHeadline>
      </RecapSlide>
      <RecapSlide tone="grape" pattern="tiles" transition="wipe">
        <RecapNumber value={1204} />
        <RecapText>pull requests merged, about five every working day.</RecapText>
      </RecapSlide>
      <RecapSlide tone="sun" pattern="burst">
        <RecapNumber value={99.98} suffix="%" format={{ minimumFractionDigits: 2 }} />
        <RecapText>uptime. Thank you, on-call.</RecapText>
      </RecapSlide>
    </Recap>
  );
}

const distance = [
  { label: "January", value: 42 },
  { label: "February", value: 38 },
  { label: "March", value: 61 },
  { label: "April", value: 74 },
  { label: "May", value: 96 },
  { label: "June", value: 118 },
  { label: "July", value: 87 },
  { label: "August", value: 65 },
  { label: "September", value: 102 },
  { label: "October", value: 79 },
  { label: "November", value: 54 },
  { label: "December", value: 31 },
];

const terrain = [
  { label: "Road", value: 46 },
  { label: "Trail", value: 28 },
  { label: "Track", value: 17 },
  { label: "Treadmill", value: 9 },
];

const kilometres = (value: number) => `${value} km`;

function YearOfRunning() {
  return (
    <Recap label="A year of running" autoplay={false} className="aspect-[4/5]">
      <RecapSlide tone="sky">
        <RecapHeadline>June was the big one</RecapHeadline>
        <RecapChart type="bar" data={distance} formatValue={kilometres} />
      </RecapSlide>
      <RecapSlide tone="coral" transition="push">
        <RecapHeadline>You peaked twice</RecapHeadline>
        <RecapChart type="line" data={distance} formatValue={kilometres} />
      </RecapSlide>
      <RecapSlide tone="grape" transition="wipe">
        <RecapHeadline>It all added up</RecapHeadline>
        <RecapChart type="area" data={distance} formatValue={kilometres} />
      </RecapSlide>
      <RecapSlide tone="lime">
        <RecapHeadline>Mostly on the road</RecapHeadline>
        <RecapChart type="donut" data={terrain} formatValue={(value) => `${value}%`} />
      </RecapSlide>
    </Recap>
  );
}

export function RecapShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A year in review"
        description="Six slides that play by themselves. Tap either side to move, swipe, or hold to pause. Each slide picks a tone, a moving pattern and a transition, and the circle opens from where you tapped."
      >
        <YearInBooks />
      </Demo>
      <Demo
        title="At your own pace"
        description="With autoplay off, slides wait for you. Type follows the size of the frame, so the same parts fit a wide shape."
      >
        <TeamYear />
      </Demo>
      <Demo
        title="Chart types"
        description="Set type on RecapChart to draw bars, a line, an area or a donut. Each one picks out its biggest value. Step through to see all four."
        className="justify-center"
      >
        <YearOfRunning />
      </Demo>
    </div>
  );
}
