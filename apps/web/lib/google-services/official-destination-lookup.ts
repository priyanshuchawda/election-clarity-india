import { OFFICIAL_GROUNDING_DESTINATIONS } from "@/data/official-destinations";
import type { AssistantGroundingOfficialSource, AssistantResponse } from "@/lib/ai/types";
import { getOfficialResourceById } from "@/lib/election/source-service";
import type { OfficialGroundingDestinationRecord } from "@/lib/google-services/official-destination-schema";

const sanitizeQueryTextPattern = /[^a-zA-Z0-9\s,.'()-]/g;

export type OfficialGroundingDestinationOption = {
  recordId: string;
  destinationLabel: string;
  destinationAddress: string;
  jurisdiction: string;
  purpose: string;
  sourceLabel: string;
  sourceUrl: string;
  sourceLastCheckedAt: string;
  sourceFreshnessStatus: string;
};

export type OfficialDestinationQueryResolution = {
  destination: OfficialGroundingDestinationOption;
  matchType: "exact_record" | "jurisdiction" | "official_fallback";
  matchedAlias?: string;
};

export const officialDestinationLookupDisclaimer =
  "Google Places is used only for navigation context after an official election source establishes the destination. This helper does not identify, assign, or verify your official polling booth.";

const officialGroundingDestinations: OfficialGroundingDestinationRecord[] =
  OFFICIAL_GROUNDING_DESTINATIONS.map((destination) => ({
    ...destination,
    aliases: [...destination.aliases],
  }));

function normalizeLookupText(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(sanitizeQueryTextPattern, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function questionReferencesOfficialDestination(
  question: string,
  destination: OfficialGroundingDestinationRecord,
) {
  const normalizedQuestion = normalizeLookupText(question);

  return destination.aliases.some((alias) =>
    ` ${normalizedQuestion} `.includes(` ${normalizeLookupText(alias)} `),
  );
}

function responseCitesOfficialResource(
  response: AssistantResponse,
  destination: OfficialGroundingDestinationRecord,
) {
  const resource = getOfficialResourceById(destination.sourceResourceId);

  return response.citations.some((citation) => citation.url === resource?.url);
}

export function buildOfficialGroundingSource(
  destination: OfficialGroundingDestinationRecord,
): AssistantGroundingOfficialSource | undefined {
  const resource = getOfficialResourceById(destination.sourceResourceId);

  if (!resource) {
    return undefined;
  }

  return {
    recordId: destination.recordId,
    label: resource.title,
    url: resource.url,
    destinationLabel: destination.destinationLabel,
    destinationAddress: destination.destinationAddress,
  };
}

export function resolveOfficialDestinationByRecordId(recordId: string) {
  return officialGroundingDestinations.find((destination) => destination.recordId === recordId);
}

function resolveOfficialDestinationOption(
  destination: OfficialGroundingDestinationRecord,
): OfficialGroundingDestinationOption | null {
  const resource = getOfficialResourceById(destination.sourceResourceId);

  if (!resource) {
    return null;
  }

  return {
    recordId: destination.recordId,
    destinationLabel: destination.destinationLabel,
    destinationAddress: destination.destinationAddress,
    jurisdiction: destination.jurisdiction,
    purpose: destination.purpose,
    sourceLabel: resource.title,
    sourceUrl: resource.url,
    sourceLastCheckedAt: resource.lastCheckedAt,
    sourceFreshnessStatus: resource.freshness.status,
  };
}

export function getOfficialGroundingDestinationOptions(): OfficialGroundingDestinationOption[] {
  return officialGroundingDestinations.flatMap((destination) => {
    const option = resolveOfficialDestinationOption(destination);

    if (!option) {
      return [];
    }

    return [option];
  });
}

export function resolveOfficialDestinationByQuery(
  query: string,
): OfficialDestinationQueryResolution | null {
  const normalizedQuery = normalizeLookupText(query);
  const fallbackDestination = resolveOfficialDestinationByRecordId("eci-headquarters");
  const fallbackOption = fallbackDestination
    ? resolveOfficialDestinationOption(fallbackDestination)
    : null;

  if (!normalizedQuery) {
    return fallbackOption
      ? {
          destination: fallbackOption,
          matchType: "official_fallback",
        }
      : null;
  }

  let bestMatch: {
    destination: OfficialGroundingDestinationRecord;
    matchedAlias: string;
    score: number;
  } | null = null;

  for (const destination of officialGroundingDestinations) {
    for (const alias of destination.aliases) {
      const normalizedAlias = normalizeLookupText(alias);

      if (!normalizedAlias || !` ${normalizedQuery} `.includes(` ${normalizedAlias} `)) {
        continue;
      }

      const score = normalizedAlias.length + (destination.jurisdiction === alias ? 20 : 0);
      if (!bestMatch || score > bestMatch.score) {
        bestMatch = {
          destination,
          matchedAlias: alias,
          score,
        };
      }
    }
  }

  if (bestMatch) {
    const option = resolveOfficialDestinationOption(bestMatch.destination);

    return option
      ? {
          destination: option,
          matchType:
            bestMatch.destination.recordId === "eci-headquarters"
              ? "official_fallback"
              : "jurisdiction",
          matchedAlias: bestMatch.matchedAlias,
        }
      : null;
  }

  return fallbackOption
    ? {
        destination: fallbackOption,
        matchType: "official_fallback",
      }
    : null;
}

export function getOfficialDestinationFallbackLinks() {
  return ["voters-portal", "electoral-search", "eci-home"].flatMap((resourceId) => {
    const resource = getOfficialResourceById(resourceId);

    if (!resource) {
      return [];
    }

    return [
      {
        label: resource.title,
        url: resource.url,
        lastCheckedAt: resource.lastCheckedAt,
      },
    ];
  });
}

export function resolveOfficialDestinationSource(
  question: string,
  response: AssistantResponse,
): AssistantGroundingOfficialSource | undefined {
  const destination = officialGroundingDestinations.find(
    (candidate) =>
      questionReferencesOfficialDestination(question, candidate) &&
      responseCitesOfficialResource(response, candidate),
  );

  if (!destination) {
    return undefined;
  }

  return buildOfficialGroundingSource(destination);
}
