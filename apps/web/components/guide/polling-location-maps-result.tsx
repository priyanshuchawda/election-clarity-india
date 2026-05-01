export function PollingLocationMapsResult({ mapsUrl }: { mapsUrl: string | null }) {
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
