import { useId } from "react";

import type { AssistantGroundingMetadata } from "@/lib/ai/types";

import { formatGroundingStatus, getGroundingStatusCopy } from "./simulator-utils";

export function GroundingPanel({ grounding }: { grounding: AssistantGroundingMetadata }) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-4 rounded-[1.25rem] border border-border bg-background/80 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 id={headingId} className="font-semibold text-foreground">
          Grounding status
        </h4>
        <span className="rounded-full border border-border bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {formatGroundingStatus(grounding.status)}
        </span>
      </div>
      <p className="leading-7 text-muted-foreground">{getGroundingStatusCopy(grounding.status)}</p>
      {grounding.officialSource ? (
        <dl className="grid gap-3 rounded-[1rem] border border-border bg-panel/70 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Official source
            </dt>
            <dd className="mt-1">
              <a
                className="font-semibold text-accent underline-offset-4 hover:underline"
                href={grounding.officialSource.url}
                target="_blank"
                rel="noreferrer"
              >
                {grounding.officialSource.label}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Official destination
            </dt>
            <dd className="mt-1 text-muted-foreground">
              {grounding.officialSource.destinationLabel}
              <br />
              {grounding.officialSource.destinationAddress}
            </dd>
          </div>
        </dl>
      ) : null}
      {grounding.place ? (
        <dl className="grid gap-3 rounded-[1rem] border border-border bg-panel/70 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Google result
            </dt>
            <dd className="mt-1 text-muted-foreground">
              {grounding.place.displayName}
              <br />
              {grounding.place.formattedAddress}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Navigation
            </dt>
            <dd className="mt-1">
              <a
                className="font-semibold text-accent underline-offset-4 hover:underline"
                href={grounding.place.googleMapsUri}
                target="_blank"
                rel="noreferrer"
              >
                Open navigation in Google Maps
              </a>
            </dd>
          </div>
        </dl>
      ) : null}
      <p className="text-xs leading-6 text-muted-foreground">
        Google Maps is navigation-only. The official source above remains the civic authority.
      </p>
    </section>
  );
}
