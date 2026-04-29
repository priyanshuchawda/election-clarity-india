import { TimelineTracker } from "@/components/timeline/timeline-tracker";
import { getOfficialElectionDataset } from "@/lib/election/source-service";

export default function TimelinePage() {
  const officialElectionDataset = getOfficialElectionDataset();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          Election timeline tracker
        </p>
        <h1 className="mt-3 font-serif text-5xl leading-tight tracking-tight">
          Track official election dates by jurisdiction.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          Select an election, state or UT, and constituency to see verified phase dates, source
          freshness, and degraded no-data states instead of static lifecycle prose.
        </p>
        <p className="mt-3 text-sm font-medium text-accent">
          Last checked: {officialElectionDataset.lastCheckedAt}
        </p>
      </section>

      <TimelineTracker records={officialElectionDataset.domainModel.phases} />
    </main>
  );
}
