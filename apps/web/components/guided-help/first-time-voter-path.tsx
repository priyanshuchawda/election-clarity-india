const firstTimeVoterSteps = [
  {
    title: "Check your roll status",
    detail: "Start with Electoral Search or the Voters' Services Portal before relying on advice.",
  },
  {
    title: "Follow the official next step",
    detail:
      "Register, correct details, or locate the right help channel from the official service.",
  },
  {
    title: "Prepare for polling day",
    detail:
      "Carry accepted ID, confirm the date, and use Maps only after an official place is known.",
  },
];

export function FirstTimeVoterPath() {
  return (
    <section
      aria-labelledby="first-time-voter-path-heading"
      className="mt-6 rounded-[1.25rem] border border-border bg-background/80 p-4"
    >
      <h3
        id="first-time-voter-path-heading"
        className="text-sm font-semibold uppercase tracking-[0.16em] text-accent"
      >
        First-time voter path
      </h3>
      <ol className="mt-4 grid gap-3 text-sm leading-6">
        {firstTimeVoterSteps.map((step, index) => (
          <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-3">
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-full border border-accent/40 bg-accent/10 font-semibold text-accent"
            >
              {index + 1}
            </span>
            <span>
              <span className="block font-semibold text-foreground">{step.title}</span>
              <span className="mt-1 block text-muted-foreground">{step.detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
