"use client";

import { useMemo, useState } from "react";

import {
  filterOfficialCandidateRecords,
  type OfficialCandidateRecord,
} from "@/lib/election/candidate-records";

function FreshnessBadge({ status }: { status: OfficialCandidateRecord["freshnessStatus"] }) {
  return (
    <span className="rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
      {status === "verified" ? "Verified source" : "Stale source"}
    </span>
  );
}

function CandidateRecordCard({ record }: { record: OfficialCandidateRecord }) {
  return (
    <article className="rounded-[1.25rem] border border-border/80 bg-panel/95 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl">{record.name}</h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            {record.party} · {record.constituency}, {record.stateOrUt}
          </p>
        </div>
        <FreshnessBadge status={record.freshnessStatus} />
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-[1rem] bg-background/80 px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Election
          </dt>
          <dd className="mt-1 text-sm text-foreground">{record.election}</dd>
        </div>
        <div className="rounded-[1rem] bg-background/80 px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Result status
          </dt>
          <dd className="mt-1 text-sm text-foreground">{record.resultStatus}</dd>
        </div>
        {record.fields.map((field) => (
          <div key={field.label} className="rounded-[1rem] bg-background/80 px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {field.label}
            </dt>
            <dd className="mt-1 text-sm text-foreground">{field.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex flex-wrap gap-3">
        <a
          className="inline-flex rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline"
          href={record.sourceUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open ECI result source
        </a>
        <a
          className="inline-flex rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline"
          href={record.affidavitPortalUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open affidavit portal
        </a>
      </div>
      <p className="mt-4 text-xs leading-6 text-muted-foreground">
        Source: {record.sourceLabel}. Last verified: {record.lastVerifiedAt}. Candidate records are
        shown for inspection only; this app does not rank, endorse, or recommend candidates.
      </p>
    </article>
  );
}

export function CandidateRecordExplorer({ records }: { records: OfficialCandidateRecord[] }) {
  const [query, setQuery] = useState("");
  const filteredRecords = useMemo(
    () => filterOfficialCandidateRecords(records, query),
    [query, records],
  );
  const recoveryLinks = useMemo(
    () => ({
      resultUrl:
        records.find((record) => record.sourceUrl)?.sourceUrl ?? "https://results.eci.gov.in/",
      affidavitUrl:
        records.find((record) => record.affidavitPortalUrl)?.affidavitPortalUrl ??
        "https://affidavit.eci.gov.in/",
    }),
    [records],
  );

  return (
    <section aria-label="Official candidate record explorer" className="space-y-5">
      <div className="rounded-[1.25rem] border border-border/80 bg-panel/95 p-5">
        <label
          className="block text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground"
          htmlFor="candidate-record-search"
          id="candidate-record-search-heading"
        >
          Search official candidate records
        </label>
        <input
          id="candidate-record-search"
          className="mt-3 w-full rounded-[1rem] border border-border bg-background px-4 py-3 text-base outline-none transition focus-visible:ring-4 focus-visible:ring-ring/60"
          placeholder="Filter by state, constituency, election, party, or candidate"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <p className="mt-3 text-sm text-muted-foreground" role="status">
          {filteredRecords.length} official record{filteredRecords.length === 1 ? "" : "s"} shown.
        </p>
      </div>

      {filteredRecords.length > 0 ? (
        <div className="grid gap-5">
          {filteredRecords.map((record) => (
            <CandidateRecordCard key={record.id} record={record} />
          ))}
        </div>
      ) : (
        <div className="rounded-[1.25rem] border border-dashed border-border bg-panel/80 p-6">
          <h2 className="font-serif text-2xl">No official candidate record in this dataset.</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Try another state, constituency, party, or candidate. For complete coverage, use the
            official ECI result source and Candidate Affidavit Portal links.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              className="inline-flex rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              href={recoveryLinks.resultUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open official ECI result lookup
            </a>
            <a
              className="inline-flex rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              href={recoveryLinks.affidavitUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open Candidate Affidavit Portal
            </a>
          </div>
          <p className="mt-4 text-xs leading-6 text-muted-foreground">
            These links are for neutral inspection only. This app does not rank, endorse, or
            recommend candidates.
          </p>
        </div>
      )}
    </section>
  );
}
