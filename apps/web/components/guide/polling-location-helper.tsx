"use client";

import { useMemo, useState } from "react";

import type { OfficialGroundingDestinationOption } from "@/lib/google-services/maps-places";
import { getFirebaseAppCheckToken } from "@/lib/firebase/app-check";
import { buildGoogleMapsSearchUrl } from "@/lib/google-services/polling-location";

type PollingLocationHelperProps = {
  electoralSearchUrl: string;
  officialDestinationOptions: OfficialGroundingDestinationOption[];
  officialPlacesDisclaimer: string;
  votersPortalUrl: string;
};

type OfficialDestinationLookupResponse = {
  provider: "google_places";
  status: "applied" | "invalid_input" | "unavailable" | "not_configured";
  disclaimer: string;
  requestId?: string;
  source?: {
    label: string;
    url: string;
    lastCheckedAt: string;
    freshnessStatus: string;
  };
  destination?: {
    recordId: string;
    label: string;
    jurisdiction: string;
    purpose: string;
    address: string;
  };
  officialSource?: {
    recordId: string;
    label: string;
    url: string;
    destinationLabel: string;
    destinationAddress: string;
  };
  place?: {
    placeId?: string;
    displayName: string;
    formattedAddress: string;
    googleMapsUri: string;
  };
  fallbackLinks: Array<{
    label: string;
    url: string;
    lastCheckedAt: string;
  }>;
};

function PollingLocationInstructions({
  electoralSearchUrl,
  votersPortalUrl,
}: Pick<PollingLocationHelperProps, "electoralSearchUrl" | "votersPortalUrl">) {
  return (
    <ol className="mt-6 space-y-3 text-sm leading-7 text-foreground">
      <li className="rounded-[1.25rem] bg-background/80 px-4 py-3">
        1. Verify the official polling station or office in the{" "}
        <a
          className="font-semibold text-accent underline-offset-4 hover:underline"
          href={votersPortalUrl}
          target="_blank"
          rel="noreferrer"
        >
          Voters&apos; Services Portal
        </a>{" "}
        or{" "}
        <a
          className="font-semibold text-accent underline-offset-4 hover:underline"
          href={electoralSearchUrl}
          target="_blank"
          rel="noreferrer"
        >
          Electoral Search
        </a>
        .
      </li>
      <li className="rounded-[1.25rem] bg-background/80 px-4 py-3">
        2. Copy the exact official station or office name and address into the helper below.
      </li>
      <li className="rounded-[1.25rem] bg-background/80 px-4 py-3">
        3. Open Google Maps only to navigate to the official destination you already verified.
      </li>
    </ol>
  );
}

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

function OfficialDestinationLookupPanel({
  options,
  disclaimer,
}: {
  options: OfficialGroundingDestinationOption[];
  disclaimer: string;
}) {
  const [selectedRecordId, setSelectedRecordId] = useState(options[0]?.recordId ?? "");
  const [lookupResult, setLookupResult] = useState<OfficialDestinationLookupResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const selectedOption = options.find((option) => option.recordId === selectedRecordId);

  async function lookupOfficialDestination() {
    if (!selectedRecordId) {
      setErrorMessage("Select an official destination before checking Google Places.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const appCheckToken = await getFirebaseAppCheckToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (appCheckToken) {
        headers["x-firebase-appcheck"] = appCheckToken;
      }

      const response = await fetch("/api/official-destination-place", {
        method: "POST",
        headers,
        body: JSON.stringify({ recordId: selectedRecordId }),
      });
      const payload = (await response.json()) as OfficialDestinationLookupResponse & {
        error?: string;
      };

      if (!response.ok) {
        setLookupResult(payload.status ? payload : null);
        setErrorMessage(payload.error ?? "Official destination lookup failed.");
        return;
      }

      setLookupResult(payload);
    } catch {
      setErrorMessage("Official destination lookup failed before Google Places could respond.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mt-6 rounded-[1.25rem] border border-border bg-background/80 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <label className="flex-1 space-y-2 text-sm font-semibold" htmlFor="official-destination">
          Official election office
          <select
            id="official-destination"
            className="w-full rounded-[1rem] border border-border bg-panel px-4 py-3 text-sm font-normal outline-none ring-ring/60 focus:ring-4"
            value={selectedRecordId}
            onChange={(event) => {
              setSelectedRecordId(event.target.value);
              setLookupResult(null);
              setErrorMessage(null);
            }}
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

function PollingLocationMapsResult({ mapsUrl }: { mapsUrl: string | null }) {
  return (
    <div className="mt-6 rounded-[1.25rem] border border-dashed border-border px-4 py-4 text-sm leading-7 text-muted-foreground">
      {mapsUrl ? (
        <>
          <p>
            The link below uses your official station details as a Google Maps search query. It does
            not choose a destination for you.
          </p>
          <a
            className="mt-3 inline-flex rounded-full border border-border bg-background px-4 py-2 font-semibold text-accent underline-offset-4 hover:underline"
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
          >
            Open the official destination in Google Maps
          </a>
        </>
      ) : (
        <p>
          Add the official location name or address above to generate a Google Maps link for that
          exact verified destination.
        </p>
      )}
    </div>
  );
}

export function PollingLocationHelper({
  electoralSearchUrl,
  officialDestinationOptions,
  officialPlacesDisclaimer,
  votersPortalUrl,
}: PollingLocationHelperProps) {
  const [locationName, setLocationName] = useState("");
  const [locationAddress, setLocationAddress] = useState("");

  const mapsUrl = useMemo(
    () => buildGoogleMapsSearchUrl(locationName, locationAddress),
    [locationAddress, locationName],
  );

  return (
    <section
      aria-labelledby="polling-location-helper-heading"
      className="rounded-[2rem] border border-border/80 bg-panel/95 p-8"
    >
      <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
        Official polling-location helper
      </p>
      <h2 id="polling-location-helper-heading" className="mt-3 font-serif text-3xl leading-tight">
        Use Google Maps only after an official polling station or election office is confirmed.
      </h2>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
        This helper does not guess your polling station. First confirm the official location in the
        Election Commission of India tools, then use Google Maps only for navigation to that exact
        destination.
      </p>

      <PollingLocationInstructions
        electoralSearchUrl={electoralSearchUrl}
        votersPortalUrl={votersPortalUrl}
      />

      {officialDestinationOptions.length > 0 ? (
        <OfficialDestinationLookupPanel
          options={officialDestinationOptions}
          disclaimer={officialPlacesDisclaimer}
        />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <label className="space-y-2 text-sm font-semibold" htmlFor="official-location-name">
          Official location name
          <input
            id="official-location-name"
            className="w-full rounded-[1rem] border border-border bg-background px-4 py-3 text-sm font-normal outline-none ring-ring/60 focus:ring-4"
            placeholder="Example: Government Girls Senior Secondary School, Booth 24"
            value={locationName}
            onChange={(event) => setLocationName(event.target.value)}
          />
        </label>
        <label className="space-y-2 text-sm font-semibold" htmlFor="official-location-address">
          Official location address
          <input
            id="official-location-address"
            className="w-full rounded-[1rem] border border-border bg-background px-4 py-3 text-sm font-normal outline-none ring-ring/60 focus:ring-4"
            placeholder="Paste the official station or office address"
            value={locationAddress}
            onChange={(event) => setLocationAddress(event.target.value)}
          />
        </label>
      </div>

      <PollingLocationMapsResult mapsUrl={mapsUrl} />
    </section>
  );
}
