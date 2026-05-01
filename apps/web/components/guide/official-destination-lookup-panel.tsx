"use client";

import type { OfficialGroundingDestinationOption } from "@/lib/google-services/maps-places";

import type { OfficialDestinationLookupResponse } from "./polling-location-types";
import { useOfficialDestinationLookup } from "./use-official-destination-lookup";

function getPlacesStatusCopy(status: OfficialDestinationLookupResponse["status"]) {
  switch (status) {
    case "applied":
      return "Google Places returned navigation context for the selected official destination.";
    case "invalid_input":
      return "The selected official destination could not be validated.";
    case "not_configured":
      return "Server-side Google Places is not configured in this environment.";
    case "unavailable":
      return "Google Places could not return a destination result right now.";
  }
}

export function OfficialDestinationLookupPanel({
  options,
  disclaimer,
}: {
  options: OfficialGroundingDestinationOption[];
  disclaimer: string;
}) {
  const {
    errorMessage,
    isLoading,
    lookupOfficialDestination,
    lookupResult,
    selectedOption,
    selectedRecordId,
    selectRecord,
  } = useOfficialDestinationLookup(options);

  return (
    <div className="mt-6 rounded-[1.25rem] border border-border bg-background/80 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <label className="flex-1 space-y-2 text-sm font-semibold" htmlFor="official-destination">
          Official election office
          <select
            id="official-destination"
            className="w-full rounded-[1rem] border border-border bg-panel px-4 py-3 text-sm font-normal outline-none ring-ring/60 focus:ring-4"
            value={selectedRecordId}
            onChange={(event) => selectRecord(event.target.value)}
          >
            {options.map((option) => (
              <option key={option.recordId} value={option.recordId}>
                {option.destinationLabel} - {option.jurisdiction}
              </option>
            ))}
          </select>
        </label>
        <button
          className="rounded-full bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
          type="button"
          disabled={isLoading || !selectedRecordId}
          onClick={() => void lookupOfficialDestination()}
        >
          {isLoading ? "Checking Places..." : "Check with Google Places"}
        </button>
      </div>

      {selectedOption ? (
        <div className="mt-4 rounded-[1rem] border border-border bg-panel px-4 py-3 text-sm leading-7 text-muted-foreground">
          <p>
            Official source:{" "}
            <a
              className="font-semibold text-accent underline-offset-4 hover:underline"
              href={selectedOption.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              {selectedOption.sourceLabel}
            </a>
          </p>
          <p>
            Source last checked {selectedOption.sourceLastCheckedAt}; freshness status{" "}
            {selectedOption.sourceFreshnessStatus}.
          </p>
          <p>
            Jurisdiction: {selectedOption.jurisdiction}. Use case: {selectedOption.purpose}
          </p>
        </div>
      ) : null}

      <div aria-live="polite">
        {errorMessage ? (
          <p className="mt-4 rounded-[1rem] border border-[#b42318]/30 bg-[#b42318]/10 px-4 py-3 text-sm text-[#b42318]">
            {errorMessage}
          </p>
        ) : null}

        {lookupResult ? (
          <div className="mt-4 rounded-[1rem] border border-border bg-panel px-4 py-4 text-sm leading-7 text-muted-foreground">
            <p className="font-semibold text-foreground">
              {getPlacesStatusCopy(lookupResult.status)}
            </p>
            {lookupResult.destination ? (
              <p className="mt-2">
                Resolved destination: {lookupResult.destination.label} for{" "}
                {lookupResult.destination.jurisdiction}.
              </p>
            ) : null}
            <p className="mt-2">{lookupResult.disclaimer}</p>
            {lookupResult.place ? (
              <div className="mt-3 rounded-[1rem] border border-border bg-background px-4 py-3">
                <p className="font-semibold text-foreground">{lookupResult.place.displayName}</p>
                <p>{lookupResult.place.formattedAddress}</p>
                <a
                  className="mt-3 inline-flex rounded-full border border-border bg-panel px-4 py-2 font-semibold text-accent underline-offset-4 hover:underline"
                  href={lookupResult.place.googleMapsUri}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Google Maps navigation result
                </a>
              </div>
            ) : (
              <div className="mt-3 rounded-[1rem] border border-dashed border-border px-4 py-3">
                <p>
                  Use the official source and fallback links below instead of relying on a map
                  result.
                </p>
              </div>
            )}
            {lookupResult.fallbackLinks.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {lookupResult.fallbackLinks.map((link) => (
                  <a
                    key={link.url}
                    className="rounded-full border border-border bg-background px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent underline-offset-4 hover:underline"
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <p className="mt-4 rounded-[1rem] border border-dashed border-border px-4 py-3 text-sm leading-7 text-muted-foreground">
            {disclaimer}
          </p>
        )}
      </div>
    </div>
  );
}
