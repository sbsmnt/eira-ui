const days = [
  {
    name: "Saturday, the river",
    stops: [
      ["9:30", "Coffee and a custard tart in the old town"],
      ["10:30", "Across the upper deck of the bridge"],
      ["11:15", "A port lodge, booked for the first visit"],
      ["13:30", "Lunch on the quay"],
      ["17:00", "Up to the gardens for the sunset"],
      ["20:00", "Dinner, booked"],
    ],
  },
  {
    name: "Sunday, the sea",
    stops: [
      ["10:00", "The old tram to Foz. Sit on the left"],
      ["11:00", "A walk along the beach"],
      ["13:00", "Grilled fish by the water"],
      ["15:00", "Back on foot, as far as you like"],
    ],
  },
] as const;

/** The document the assistant writes. */
export function Plan() {
  return (
    <article className="mx-auto grid max-w-prose gap-8 p-6 sm:p-10">
      <header>
        <h2 className="text-3xl font-semibold tracking-tight">A weekend in Porto</h2>
        <p className="mt-2 text-muted-foreground">
          Two days on foot, with two things booked and the rest left open.
        </p>
      </header>
      {days.map(({ name, stops }) => (
        <section key={name}>
          <h3 className="border-b pb-2 text-lg font-semibold">{name}</h3>
          <ol className="mt-3 grid gap-3">
            {stops.map(([time, what]) => (
              <li key={time} className="grid grid-cols-[4rem_1fr] text-sm leading-relaxed">
                <span className="text-muted-foreground tabular-nums">{time}</span>
                {what}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </article>
  );
}
