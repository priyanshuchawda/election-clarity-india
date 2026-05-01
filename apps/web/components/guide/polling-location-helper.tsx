"use client";

import { useMemo, useState } from "react";

import { buildGoogleMapsSearchUrl } from "@/lib/google-services/polling-location";

import { OfficialDestinationLookupPanel } from "./official-destination-lookup-panel";
import { PollingLocationInstructions } from "./polling-location-instructions";
import { PollingLocationMapsResult } from "./polling-location-maps-result";
import type { PollingLocationHelperProps } from "./polling-location-types";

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
