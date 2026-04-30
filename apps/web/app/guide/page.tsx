import { getOfficialResourceById, getOfficialElectionDataset } from "@/lib/election/source-service";
import { PollingLocationHelper } from "@/components/guide/polling-location-helper";
import {
  getOfficialGroundingDestinationOptions,
  officialDestinationLookupDisclaimer,
} from "@/lib/google-services/maps-places";

export default function GuidePage() {
  const officialElectionDataset = getOfficialElectionDataset();
  const officialDestinationOptions = getOfficialGroundingDestinationOptions();
  const votersPortal = getOfficialResourceById("voters-portal");
  const electoralSearch = getOfficialResourceById("electoral-search");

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
          This guide now uses normalized official ECI source records for the targeted MVP flows and
          shows when those references were last checked.
        </p>
        <p className="mt-3 text-sm font-medium text-accent">
          Last checked: {officialElectionDataset.lastCheckedAt}
        </p>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-[2rem] border border-border/80 bg-panel/95 p-8">
          <h2 className="font-serif text-3xl">Guide sections</h2>
          <div className="mt-6 space-y-6">
            {officialElectionDataset.guideSections.map((section) => (
              <article
                key={section.title}
                className="rounded-[1.5rem] border border-border bg-background/80 p-5"
              >
                <h3 className="font-serif text-2xl">{section.title}</h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">{section.summary}</p>
                <ul className="mt-4 space-y-3 text-sm leading-7 text-foreground">
                  {section.items.map((item) => (
                    <li key={item} className="rounded-2xl bg-panel px-4 py-3">
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-3">
                  {section.sourceResourceIds.map((resourceId) => {
                    const resource = getOfficialResourceById(resourceId);

                    if (!resource) {
                      return null;
                    }

                    return (
                      <a
                        key={resource.id}
                        className="rounded-full border border-border bg-panel px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {resource.title}
                      </a>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </div>

        <section
          aria-labelledby="polling-checklist-heading"
          className="rounded-[2rem] border border-border/80 bg-[#1b2430] p-8 text-white"
        >
          <h2 id="polling-checklist-heading" className="font-serif text-3xl">
            Official Sources in This Flow
          </h2>
          <ul className="mt-5 space-y-4 text-sm leading-7 text-slate-100">
            {officialElectionDataset.resources.map((resource) => (
              <li
                key={resource.id}
                className="rounded-[1.25rem] border border-white/10 bg-white/6 px-4 py-4"
              >
                <a
                  className="font-semibold text-cyan-100 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-sm"
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {resource.title}
                </a>
                <p className="mt-1 text-slate-300">{resource.description}</p>
                <p className="mt-2 tabular-nums text-xs uppercase tracking-[0.16em] text-slate-400">
                  Last checked {resource.lastCheckedAt}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </section>

      <PollingLocationHelper
        electoralSearchUrl={electoralSearch?.url ?? "https://electoralsearch.eci.gov.in/"}
        officialDestinationOptions={officialDestinationOptions}
        officialPlacesDisclaimer={officialDestinationLookupDisclaimer}
        votersPortalUrl={votersPortal?.url ?? "https://voters.eci.gov.in/"}
      />
    </main>
  );
}
