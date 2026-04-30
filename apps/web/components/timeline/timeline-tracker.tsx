"use client";

import { useMemo, useState } from "react";
import { CalendarPlus } from "lucide-react";

import {
  getOfficialTimelineOptions,
  resolveOfficialTimelineRecords,
  type OfficialTimelineRecord,
} from "@/lib/election/timeline-records";
import { generateCalendarDeepLink } from "@/lib/google-services/calendar-deeplinks";

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function FreshnessBadge({ status }: { status: OfficialTimelineRecord["freshnessStatus"] }) {
  const label =
    status === "verified"
      ? "Verified source"
      : status === "stale"
        ? "Stale source"
        : "Unavailable source";

  return (
    <span className="rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
      {label}
    </span>
  );
}

function getCalendarEventType(record: OfficialTimelineRecord) {
  if (record.phaseCode === "polling") return "polling_day";
  if (record.phaseCode === "counting") return "counting_day";
  if (record.phaseCode === "results") return "results_day";
  if (record.phaseCode === "nomination") return "nomination_filing";

  return "custom";
}

function buildTimelineCalendarLink(record: OfficialTimelineRecord) {
  if (!record.startDate || record.freshnessStatus !== "verified") {
    return undefined;
  }

  return generateCalendarDeepLink({
    title: `${record.electionName}: ${record.phaseName}`,
    description: [
      record.summary,
      `Official source: ${record.sourceLabel}`,
      record.sourceUrl,
      `Last verified: ${record.lastVerifiedAt}`,
      `Freshness: ${record.freshnessReason}`,
      "Timezone: Asia/Kolkata. Verify current local details before acting.",
    ].join("\n"),
    startDate: record.startDate,
    endDate: record.endDate,
    location: record.constituency
      ? `${record.constituency}, ${record.stateOrUt}`
      : record.stateOrUt || "India",
    timeZone: "Asia/Kolkata",
    eventType: getCalendarEventType(record),
  });
}

function TimelineRecordRow({ record }: { record: OfficialTimelineRecord }) {
  const calendarLink = buildTimelineCalendarLink(record);

  return (
    <article className="rounded-[1.25rem] border border-border/80 bg-panel/95 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {record.dateLabel}
          </p>
          <h2 className="mt-2 font-serif text-3xl">{record.phaseName}</h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            {record.constituency
              ? `${record.constituency}, ${record.stateOrUt}`
              : record.stateOrUt || "India"}{" "}
            · {record.electionName}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            {formatStatus(record.status)}
          </span>
          <FreshnessBadge status={record.freshnessStatus} />
        </div>
      </div>

      <p className="mt-4 text-sm leading-7 text-foreground">{record.summary}</p>

      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-[1rem] bg-background/80 px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Phase
          </dt>
          <dd className="mt-1 text-sm text-foreground">{formatStatus(record.phaseCode)}</dd>
        </div>
        <div className="rounded-[1rem] bg-background/80 px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Last verified
          </dt>
          <dd className="mt-1 text-sm text-foreground">{record.lastVerifiedAt}</dd>
        </div>
        <div className="rounded-[1rem] bg-background/80 px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Source state
          </dt>
          <dd className="mt-1 text-sm text-foreground">{record.freshnessStatus}</dd>
        </div>
      </dl>

      <div className="mt-5 flex flex-wrap gap-3">
        <a
          className="inline-flex rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline"
          href={record.sourceUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open official source
        </a>
        {calendarLink?.success ? (
          <a
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href={calendarLink.url}
            target="_blank"
            rel="noreferrer"
          >
            <CalendarPlus className="size-4" aria-hidden="true" />
            Add to Google Calendar
          </a>
        ) : (
          <span className="rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-muted-foreground">
            Calendar unavailable until source date is verified
          </span>
        )}
      </div>
      <p className="mt-4 text-xs leading-6 text-muted-foreground">
        Source: {record.sourceLabel}. {record.freshnessReason}
      </p>
    </article>
  );
}

export function TimelineTracker({ records }: { records: OfficialTimelineRecord[] }) {
  const options = useMemo(() => getOfficialTimelineOptions(records), [records]);
  const [electionId, setElectionId] = useState(options.elections[0]?.id ?? "");
  const [stateOrUt, setStateOrUt] = useState("");
  const [constituency, setConstituency] = useState("");

  const resolution = useMemo(
    () => resolveOfficialTimelineRecords({ electionId, stateOrUt, constituency }, records),
    [constituency, electionId, records, stateOrUt],
  );
  const constituencyOptions = useMemo(() => {
    const selectedState = stateOrUt.trim().toLowerCase();

    return records
      .filter((record) => {
        if (!record.constituency) return false;
        if (!selectedState) return true;

        return record.stateOrUt?.toLowerCase().includes(selectedState);
      })
      .map((record) => record.constituency)
      .filter((value, index, values): value is string => !!value && values.indexOf(value) === index)
      .sort();
  }, [records, stateOrUt]);

  return (
    <section aria-label="Official election timeline tracker" className="space-y-5">
      <div className="rounded-[1.25rem] border border-border/80 bg-panel/95 p-5">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="block text-sm font-semibold text-foreground">
            Election
            <select
              className="mt-2 w-full rounded-[1rem] border border-border bg-background px-4 py-3 text-base outline-none transition focus-visible:ring-4 focus-visible:ring-ring/60"
              value={electionId}
              onChange={(event) => setElectionId(event.target.value)}
            >
              {options.elections.map((election) => (
                <option key={election.id} value={election.id}>
                  {election.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold text-foreground">
            State or UT
            <input
              className="mt-2 w-full rounded-[1rem] border border-border bg-background px-4 py-3 text-base outline-none transition focus-visible:ring-4 focus-visible:ring-ring/60"
              list="timeline-state-options"
              placeholder="India or Uttar Pradesh"
              value={stateOrUt}
              onChange={(event) => setStateOrUt(event.target.value)}
            />
          </label>

          <label className="block text-sm font-semibold text-foreground">
            Constituency
            <input
              className="mt-2 w-full rounded-[1rem] border border-border bg-background px-4 py-3 text-base outline-none transition focus-visible:ring-4 focus-visible:ring-ring/60"
              list="timeline-constituency-options"
              placeholder="Varanasi"
              value={constituency}
              onChange={(event) => setConstituency(event.target.value)}
            />
          </label>
        </div>

        <datalist id="timeline-state-options">
          {options.states.map((state) => (
            <option key={state} value={state} />
          ))}
        </datalist>
        <datalist id="timeline-constituency-options">
          {constituencyOptions.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>

        <p className="mt-4 text-sm leading-7 text-muted-foreground" role="status">
          {resolution.message} {resolution.records.length} official phase
          {resolution.records.length === 1 ? "" : "s"} shown. Freshness:{" "}
          {resolution.freshnessStatus}.
        </p>
      </div>

      {resolution.records.length > 0 ? (
        <div className="grid gap-5">
          {resolution.records.map((record) => (
            <TimelineRecordRow key={record.id} record={record} />
          ))}
        </div>
      ) : (
        <div className="rounded-[1.25rem] border border-dashed border-border bg-panel/80 p-6">
          <h2 className="font-serif text-2xl">
            No loaded official timeline for this jurisdiction.
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            The tracker is intentionally degrading instead of guessing. Use the national official
            schedule links below, or provide a jurisdiction already present in the verified dataset.
          </p>
          <div className="mt-5 grid gap-3">
            {resolution.fallbackRecords.slice(0, 3).map((record) => (
              <a
                key={record.id}
                className="font-semibold text-accent underline-offset-4 hover:underline"
                href={record.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                {record.phaseName} · {record.sourceLabel}
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
