import type { PollingLocationHelperProps } from "./polling-location-types";

export function PollingLocationInstructions({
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
