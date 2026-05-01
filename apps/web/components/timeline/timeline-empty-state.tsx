"use client";

import type { OfficialTimelineRecord } from "@/lib/election/timeline-records";

import type { TimelineJurisdictionChoice } from "./timeline-utils";

type TimelineEmptyStateProps = {
  fallbackRecords: OfficialTimelineRecord[];
  jurisdictionChoices: TimelineJurisdictionChoice[];
  onConstituencyChoice: (stateOrUt: string, constituency: string) => void;
  onStateChoice: (stateOrUt: string) => void;
  stateChoices: string[];
};

export function TimelineEmptyState({
  fallbackRecords,
  jurisdictionChoices,
  onConstituencyChoice,
  onStateChoice,
  stateChoices,
}: TimelineEmptyStateProps) {
  return (
    <div className="rounded-[1.25rem] border border-dashed border-border bg-panel/80 p-6">
      <h2 className="font-serif text-2xl">No loaded official timeline for this jurisdiction.</h2>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        The tracker is intentionally degrading instead of guessing. Use the national official
        schedule links below, or provide a jurisdiction already present in the verified dataset.
      </p>
      <div className="mt-5 rounded-[1rem] border border-border bg-background/80 px-4 py-4">
        <p className="text-sm font-semibold text-foreground">Try a loaded jurisdiction choice:</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {stateChoices.slice(0, 3).map((state) => (
            <button
              key={`fallback-${state}`}
              type="button"
              className="rounded-full border border-border bg-panel px-3 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => onStateChoice(state)}
            >
              Use State/UT: {state}
            </button>
          ))}
          {jurisdictionChoices.slice(0, 3).map((choice) => (
            <button
              key={`fallback-${choice.stateOrUt}-${choice.constituency}`}
              type="button"
              className="rounded-full border border-border bg-panel px-3 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => onConstituencyChoice(choice.stateOrUt, choice.constituency)}
            >
              Use constituency: {choice.constituency}, {choice.stateOrUt}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 grid gap-3">
        {fallbackRecords.slice(0, 3).map((record) => (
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
  );
}
