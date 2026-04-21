import { mockElectionDataset } from "@/lib/election/mock-data";

export default function GuidePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          First-time voter guide
        </p>
        <h1 className="mt-3 max-w-3xl font-serif text-5xl leading-tight tracking-tight">
          A step-by-step walkthrough for first-time voters in India.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          This page uses clearly labeled mock practice data while we shape the
          real product flow. The structure mirrors the kind of guidance the app
          will later provide from official sources.
        </p>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-[2rem] border border-border/80 bg-panel/95 p-8">
          <h2 className="font-serif text-3xl">Guide sections</h2>
          <div className="mt-6 space-y-6">
            {mockElectionDataset.guideSections.map((section) => (
              <article
                key={section.title}
                className="rounded-[1.5rem] border border-border bg-background/80 p-5"
              >
                <h3 className="font-serif text-2xl">{section.title}</h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  {section.summary}
                </p>
                <ul className="mt-4 space-y-3 text-sm leading-7 text-foreground">
                  {section.items.map((item) => (
                    <li key={item} className="rounded-2xl bg-panel px-4 py-3">
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>

        <section
          aria-labelledby="polling-checklist-heading"
          className="rounded-[2rem] border border-border/80 bg-[#1b2430] p-8 text-white"
        >
          <h2 id="polling-checklist-heading" className="font-serif text-3xl">
            Polling-day checklist
          </h2>
          <ul className="mt-5 space-y-4 text-sm leading-7 text-slate-100">
            {mockElectionDataset.pollingChecklist.map((item) => (
              <li
                key={item.title}
                className="rounded-[1.25rem] border border-white/10 bg-white/6 px-4 py-4"
              >
                <p className="font-semibold">{item.title}</p>
                <p className="mt-1 text-slate-300">{item.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      </section>
    </main>
  );
}
