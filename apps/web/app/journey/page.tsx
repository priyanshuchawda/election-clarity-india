import type { Metadata } from "next";
import Link from "next/link";
import { CalendarPlus, ExternalLink, MessageSquareText, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LanguageSelector } from "@/components/translation/language-selector";
import { generateCalendarDeepLink } from "@/lib/google-services/calendar-deeplinks";
import { getOfficialElectionDataset, getOfficialResourceById } from "@/lib/election/source-service";
import { voterJourneyStages, type VoterJourneyStage } from "@/lib/election/voter-journey";
import type { OfficialTimelineRecord } from "@/lib/election/types";

export const metadata: Metadata = {
  title: "Voter Journey",
  description:
    "A source-backed Indian voter journey from election type and eligibility through registration, polling day, counting, and help channels.",
};

function resolveCalendarRecord(stage: VoterJourneyStage, records: OfficialTimelineRecord[]) {
  if (!stage.calendarPhaseCode) {
    return undefined;
  }

  return records.find(
    (record) =>
      record.phaseCode === stage.calendarPhaseCode &&
      record.electionLevel === "national" &&
      record.freshnessStatus === "verified",
  );
}

function buildCalendarUrl(stage: VoterJourneyStage, record: OfficialTimelineRecord) {
  return generateCalendarDeepLink({
    title: `${record.electionName}: ${record.phaseName}`,
    description: [
      stage.voterAction,
      `Official source: ${record.sourceLabel}`,
      record.sourceUrl,
      `Freshness: ${record.freshnessReason}`,
    ].join("\n"),
    startDate: record.startDate,
    endDate: record.endDate,
    location: record.stateOrUt ?? "India",
    eventType:
      record.phaseCode === "polling"
        ? "polling_day"
        : record.phaseCode === "counting" || record.phaseCode === "results"
          ? "counting_day"
          : "custom",
  });
}

export default function JourneyPage() {
  const officialElectionDataset = getOfficialElectionDataset();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          Full voter journey
        </p>
        <h1 className="mt-3 max-w-4xl font-serif text-5xl leading-tight tracking-tight">
          Follow the Indian election process from first question to official result.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          This flow is intentionally procedural: it tells voters what to understand, what to do,
          which official source to check, and what to ask the assistant without drifting into
          persuasion.
        </p>
        <p className="mt-3 text-sm font-medium text-accent">
          Source registry last checked: {officialElectionDataset.lastCheckedAt}
        </p>
      </section>

      <LanguageSelector
        sourceLabel="Full voter journey summary"
        sourceText="This voter journey explains election type, eligibility, registration or updates, timeline tracking, candidate records, polling-day preparation, counting, results, and official help channels without giving political advice."
      />

      <section
        aria-labelledby="journey-principles-heading"
        className="grid gap-4 rounded-[2rem] border border-border/80 bg-[#1b2430] p-6 text-white md:grid-cols-3 md:p-8"
      >
        <h2 id="journey-principles-heading" className="font-serif text-3xl md:col-span-3">
          Journey rules
        </h2>
        {[
          "Use deterministic official-source guidance before AI narration.",
          "Mark missing local dates as unknown instead of guessing.",
          "Explain process and records, never voting recommendations.",
        ].map((rule) => (
          <div key={rule} className="rounded-[1.25rem] border border-white/10 bg-white/6 p-4">
            <ShieldCheck className="size-5 text-cyan-100" aria-hidden="true" />
            <p className="mt-3 text-sm leading-7 text-slate-100">{rule}</p>
          </div>
        ))}
      </section>

      <ol aria-label="Full voter journey stages" className="space-y-5">
        {voterJourneyStages.map((stage, index) => {
          const calendarRecord = resolveCalendarRecord(
            stage,
            officialElectionDataset.timelineRecords,
          );
          const calendarLink = calendarRecord ? buildCalendarUrl(stage, calendarRecord) : undefined;

          return (
            <li key={stage.id}>
              <article className="rounded-[2rem] border border-border/80 bg-panel/95 p-6 shadow-[0_16px_60px_-42px_rgba(10,35,66,0.5)] md:p-8">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="max-w-3xl">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
                      Stage {index + 1}
                    </p>
                    <h2 className="mt-2 font-serif text-3xl leading-tight">{stage.title}</h2>
                  </div>
                  {calendarLink?.success ? (
                    <Button asChild variant="outline" className="w-full md:w-auto">
                      <a href={calendarLink.url} target="_blank" rel="noopener noreferrer">
                        <CalendarPlus className="size-4" aria-hidden="true" />
                        Add verified date
                      </a>
                    </Button>
                  ) : (
                    <p className="rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      No fixed date loaded
                    </p>
                  )}
                </div>

                <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1fr]">
                  <section
                    aria-labelledby={`${stage.id}-meaning`}
                    className="rounded-2xl bg-background/80 p-4"
                  >
                    <h3
                      id={`${stage.id}-meaning`}
                      className="text-sm font-semibold uppercase tracking-[0.16em] text-accent"
                    >
                      What it means
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-muted-foreground">
                      {stage.whatItMeans}
                    </p>
                  </section>
                  <section
                    aria-labelledby={`${stage.id}-action`}
                    className="rounded-2xl bg-background/80 p-4"
                  >
                    <h3
                      id={`${stage.id}-action`}
                      className="text-sm font-semibold uppercase tracking-[0.16em] text-accent"
                    >
                      What to do
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-muted-foreground">
                      {stage.voterAction}
                    </p>
                  </section>
                </div>

                <section
                  aria-labelledby={`${stage.id}-assistant-prompt`}
                  className="mt-4 rounded-2xl border border-border bg-background/80 p-4"
                >
                  <h3
                    id={`${stage.id}-assistant-prompt`}
                    className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-accent"
                  >
                    <MessageSquareText className="size-4" aria-hidden="true" />
                    Assistant prompt suggestion
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-foreground">{stage.assistantPrompt}</p>
                </section>

                <section aria-labelledby={`${stage.id}-sources`} className="mt-4">
                  <h3
                    id={`${stage.id}-sources`}
                    className="text-sm font-semibold uppercase tracking-[0.16em] text-accent"
                  >
                    Official sources
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {stage.sourceResourceIds.map((resourceId) => {
                      const resource = getOfficialResourceById(resourceId);

                      if (!resource) {
                        return null;
                      }

                      return (
                        <a
                          key={resource.id}
                          className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {resource.title}
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      );
                    })}
                    {calendarRecord ? (
                      <a
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        href={calendarRecord.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {calendarRecord.sourceLabel}
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </section>
              </article>
            </li>
          );
        })}
      </ol>

      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8">
        <h2 className="font-serif text-3xl">Need a guided answer?</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground">
          Use the simulator for scenario-specific guidance. It keeps the same neutrality boundary
          and should mark missing local facts as unavailable instead of inventing them.
        </p>
        <Button asChild className="mt-5">
          <Link href="/simulator">Open scenario simulator</Link>
        </Button>
      </section>
    </main>
  );
}
