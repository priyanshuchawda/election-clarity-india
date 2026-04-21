import { mockElectionDataset } from "@/lib/election/mock-data";
import { cn } from "@/lib/utils";

const statusCopy = {
  completed: "Completed",
  current: "Current stage",
  upcoming: "Upcoming",
} as const;

export default function TimelinePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          Election timeline tracker
        </p>
        <h1 className="mt-3 font-serif text-5xl leading-tight tracking-tight">
          See where a voter sits in the election lifecycle.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          This mock timeline models the product structure for a future
          source-backed India election tracker. Exactly one stage is marked as
          current so the UI can teach the flow clearly.
        </p>
      </section>

      <section className="space-y-4">
        {mockElectionDataset.stages.map((stage, index) => (
          <article
            key={stage.slug}
            className={cn(
              "relative rounded-[1.75rem] border bg-panel/95 p-6 shadow-[0_14px_36px_-30px_rgba(10,35,66,0.5)]",
              stage.status === "current"
                ? "border-accent/60 ring-4 ring-ring/60"
                : "border-border/80",
            )}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Stage {index + 1}
                </p>
                <h2 className="font-serif text-3xl">{stage.label}</h2>
                <p className="text-sm font-medium text-accent">{stage.timeframe}</p>
                <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
                  {stage.details}
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]",
                  stage.status === "completed" &&
                    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
                  stage.status === "current" &&
                    "bg-accent text-accent-foreground",
                  stage.status === "upcoming" &&
                    "bg-muted text-foreground",
                )}
              >
                {statusCopy[stage.status]}
              </span>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

