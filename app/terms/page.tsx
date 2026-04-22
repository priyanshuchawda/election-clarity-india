const termsSections = [
  {
    title: "Acceptable use",
    body: [
      "Use the product for election-process education, official-source lookup, and general informational guidance within the current India-focused scope.",
      "Do not use the product to seek political persuasion, recommendation, or campaign-style targeting. The assistant is intentionally designed to refuse that class of request.",
    ],
  },
  {
    title: "No official or legal representation",
    body: [
      "The product is an educational software surface and is not the Election Commission of India, a government portal, or a law office.",
      "Users should verify time-sensitive or official action items through the cited official sources before acting.",
    ],
  },
  {
    title: "Service limitations",
    body: [
      "The assistant may use fallback or template responses when a live model is unavailable or when a request falls into a guarded safety path.",
      "Availability, source freshness, and rate-limiting posture may change as the service evolves.",
    ],
  },
  {
    title: "Content boundaries",
    body: [
      "The service is designed to explain election process, timelines, polling-day steps, myths, and official candidate-record navigation.",
      "It is not intended to tell users who to vote for or to replace official source materials.",
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">Legal</p>
        <h1 className="mt-3 font-serif text-5xl leading-tight tracking-tight">Terms of Use</h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          These terms describe the intended use boundaries for Election Clarity India in its current
          product form.
        </p>
        <p className="mt-3 text-sm font-medium text-accent">Last updated: April 22, 2026</p>
      </section>

      <section className="grid gap-5">
        {termsSections.map((section) => (
          <article
            key={section.title}
            className="rounded-[1.75rem] border border-border/80 bg-panel/95 p-8"
          >
            <h2 className="font-serif text-3xl">{section.title}</h2>
            <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
