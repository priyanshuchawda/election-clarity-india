import { CandidateRecordExplorer } from "@/components/candidates/candidate-record-explorer";
import { officialCandidateRecords } from "@/lib/election/candidate-records";
import { getOfficialResourceById, getOfficialElectionDataset } from "@/lib/election/source-service";

export default function CandidatesPage() {
  const officialElectionDataset = getOfficialElectionDataset();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          Candidate explorer
        </p>
        <h1 className="mt-3 font-serif text-5xl leading-tight tracking-tight">
          Structured candidate information, kept neutral by design.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          Search the official-record sample currently verified from ECI result pages, then open the
          original source or affidavit portal for complete candidate filings.
        </p>
        <p className="mt-3 text-sm font-medium text-accent">
          Last checked: {officialElectionDataset.lastCheckedAt}
        </p>
      </section>

      <CandidateRecordExplorer records={officialCandidateRecords} />

      <section className="grid gap-5 lg:grid-cols-2">
        {officialElectionDataset.candidateGuides.map((guide) => {
          const resource = getOfficialResourceById(guide.sourceResourceId);

          if (!resource) {
            return null;
          }

          return (
            <article
              key={guide.title}
              className="rounded-[2rem] border border-border/80 bg-panel/95 p-6 shadow-[0_14px_36px_-30px_rgba(10,35,66,0.45)]"
            >
              <h2 className="font-serif text-3xl">{guide.title}</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{guide.description}</p>
              <ul className="mt-5 space-y-3">
                {guide.availableFields.map((field) => (
                  <li
                    key={field}
                    className="rounded-[1.25rem] bg-background/80 px-4 py-3 text-sm leading-7"
                  >
                    {field}
                  </li>
                ))}
              </ul>
              <a
                className="mt-5 inline-flex rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline"
                href={resource.url}
                target="_blank"
                rel="noreferrer"
              >
                Open {resource.title}
              </a>
              <p className="mt-3 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                Last checked {resource.lastCheckedAt}
              </p>
            </article>
          );
        })}
      </section>
    </main>
  );
}
