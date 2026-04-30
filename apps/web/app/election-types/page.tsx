import type { Metadata } from "next";
import { ExternalLink, FileQuestion, ShieldAlert } from "lucide-react";

import { LanguageSelector } from "@/components/translation/language-selector";
import { electionTypeEducationRecords } from "@/lib/election/election-type-education";

export const metadata: Metadata = {
  title: "Election Types",
  description:
    "Source-backed education for Lok Sabha, Vidhan Sabha, Rajya Sabha, municipal, panchayat, and by-election process boundaries in India.",
};

export default function ElectionTypesPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          Election type guide
        </p>
        <h1 className="mt-3 max-w-4xl font-serif text-5xl leading-tight tracking-tight">
          Learn which Indian election process applies before asking for dates or steps.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          This page separates general process education from verified loaded facts. It does not
          claim live schedules, candidate lists, polling booths, wards, or local body data unless a
          cited official record is loaded.
        </p>
      </section>

      <section
        aria-labelledby="uncertainty-boundary-heading"
        className="rounded-[2rem] border border-border/80 bg-[#1b2430] p-6 text-white md:p-8"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-start">
          <ShieldAlert className="size-7 shrink-0 text-cyan-100" aria-hidden="true" />
          <div>
            <h2 id="uncertainty-boundary-heading" className="font-serif text-3xl">
              Current-fact boundary
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-200">
              Election type explanations below are general civic education. Current dates,
              candidates, wards, reservations, polling stations, and results must come from the
              cited official authority for that jurisdiction. If this repo has no loaded record, the
              assistant should say the fact is unavailable instead of filling the gap.
            </p>
          </div>
        </div>
      </section>

      <LanguageSelector
        sourceLabel="Election type boundary summary"
        sourceText="This election type guide explains Lok Sabha, Vidhan Sabha, Rajya Sabha, municipal, panchayat, and by-election processes while separating general education from verified current facts."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {electionTypeEducationRecords.map((record) => (
          <article
            key={record.slug}
            id={record.slug}
            className="rounded-[2rem] border border-border/80 bg-panel/95 p-6 md:p-8"
          >
            <div className="flex items-start gap-3">
              <FileQuestion className="mt-1 size-6 shrink-0 text-accent" aria-hidden="true" />
              <div>
                <h2 className="font-serif text-3xl leading-tight">{record.name}</h2>
                <p className="mt-2 text-sm font-semibold uppercase tracking-[0.16em] text-accent">
                  {record.whoConductsIt}
                </p>
              </div>
            </div>

            <dl className="mt-6 space-y-4">
              <div>
                <dt className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
                  Plain-language role
                </dt>
                <dd className="mt-2 text-sm leading-7 text-muted-foreground">
                  {record.plainLanguageRole}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
                  Voter relevance
                </dt>
                <dd className="mt-2 text-sm leading-7 text-muted-foreground">
                  {record.voterRelevance}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
                  Data boundary
                </dt>
                <dd className="mt-2 rounded-2xl border border-border bg-background/80 p-4 text-sm leading-7 text-foreground">
                  {record.dataBoundary}
                </dd>
              </div>
            </dl>

            <section aria-labelledby={`${record.slug}-steps-heading`} className="mt-6">
              <h3
                id={`${record.slug}-steps-heading`}
                className="text-sm font-semibold uppercase tracking-[0.16em] text-accent"
              >
                Safe process steps
              </h3>
              <ol className="mt-3 space-y-2 text-sm leading-7 text-muted-foreground">
                {record.processSteps.map((step) => (
                  <li key={step} className="rounded-2xl bg-background/80 px-4 py-3">
                    {step}
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby={`${record.slug}-prompt-heading`} className="mt-6">
              <h3
                id={`${record.slug}-prompt-heading`}
                className="text-sm font-semibold uppercase tracking-[0.16em] text-accent"
              >
                Assistant-safe prompt
              </h3>
              <p className="mt-3 rounded-2xl border border-border bg-background/80 p-4 text-sm leading-7 text-foreground">
                {record.assistantSafePrompt}
              </p>
            </section>

            <section aria-labelledby={`${record.slug}-sources-heading`} className="mt-6">
              <h3
                id={`${record.slug}-sources-heading`}
                className="text-sm font-semibold uppercase tracking-[0.16em] text-accent"
              >
                Official sources
              </h3>
              <div className="mt-3 flex flex-wrap gap-3">
                {record.citations.map((citation) => (
                  <a
                    key={`${record.slug}-${citation.url}`}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={citation.note}
                  >
                    {citation.label}
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </section>
          </article>
        ))}
      </div>
    </main>
  );
}
