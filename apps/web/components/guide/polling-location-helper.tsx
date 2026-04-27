"use client";

import { useMemo, useState } from "react";

import { buildGoogleMapsSearchUrl } from "@/lib/google-services/polling-location";

type PollingLocationHelperProps = {
  electoralSearchUrl: string;
  votersPortalUrl: string;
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
