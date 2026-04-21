import {
  getOfficialResourceById,
  getOfficialElectionDataset,
} from "@/lib/election/source-service";

export default function TimelinePage() {
  const officialElectionDataset = getOfficialElectionDataset();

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
          This timeline now reflects a source-backed official process map for
          the targeted MVP instead of a mock current-election tracker.
        </p>
        <p className="mt-3 text-sm font-medium text-accent">
          Last checked: {officialElectionDataset.lastCheckedAt}
        </p>
      </section>

      <section className="space-y-4">
        {officialElectionDataset.lifecycleStages.map((stage, index) => (
          <article
            key={stage.slug}
            className="relative rounded-[1.75rem] border border-border/80 bg-panel/95 p-6 shadow-[0_14px_36px_-30px_rgba(10,35,66,0.5)]"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Stage {index + 1}
                </p>
                <h2 className="font-serif text-3xl">{stage.label}</h2>
                <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
                  {stage.details}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              {stage.sourceResourceIds.map((resourceId) => {
                const resource = getOfficialResourceById(resourceId);

                if (!resource) {
                  return null;
                }

                return (
                  <a
                    key={resource.id}
                    className="rounded-full border border-border bg-background/80 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent"
                    href={resource.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {resource.title}
                  </a>
                );
              })}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
