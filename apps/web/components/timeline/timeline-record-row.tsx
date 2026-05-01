import { CalendarPlus } from "lucide-react";

import type { OfficialTimelineRecord } from "@/lib/election/timeline-records";

import { buildTimelineCalendarLink, formatStatus } from "./timeline-utils";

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

export function TimelineRecordRow({ record }: { record: OfficialTimelineRecord }) {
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
