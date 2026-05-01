import { z } from "zod";

import type {
  AssistantGroundedPlace,
  AssistantGroundingMetadata,
  AssistantGroundingOfficialSource,
  AssistantGroundingStatus,
  AssistantMode,
  AssistantRequest,
  AssistantResponse,
} from "@/lib/ai/types";
import { getOfficialResourceById } from "@/lib/election/source-service";
import { fetchWithTimeout } from "@/lib/security/request-utils";

const locationSensitivePattern =
  /(polling station|polling booth|polling location|polling office|booth|where.*vote|where.*poll|where is.*(eci|election commission)|election office|nearest election office|how do i reach|get there|directions|navigate|route|location)/i;
const requiredGroundingPattern =
  /(where is|where can i|nearest|how do i reach|get there|directions|navigate|route)/i;
const officialCitationPattern =
  /(eci\.gov\.in|voters\.eci\.gov\.in|electoralsearch\.eci\.gov\.in)/i;
const sanitizeQueryTextPattern = /[^a-zA-Z0-9\s,.'()-]/g;
const PLACES_FETCH_TIMEOUT_MS = 8_000;

type PollingGroundingPolicy = {
  allowed: boolean;
  required: boolean;
  shouldReport: boolean;
  officialSource?: AssistantGroundingOfficialSource;
};

type PollingPlaceLookupResult = {
  status: Exclude<AssistantGroundingStatus, "not_allowed">;
  place?: AssistantGroundedPlace;
};

type PollingPlaceLookupOptions = {
  apiKey?: string | null;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

type OfficialGroundingDestinationRecord = {
  recordId: string;
  sourceResourceId: string;
  destinationLabel: string;
  destinationAddress: string;
  aliases: string[];
};

export type OfficialGroundingDestinationOption = {
  recordId: string;
  destinationLabel: string;
  destinationAddress: string;
  sourceLabel: string;
  sourceUrl: string;
  sourceLastCheckedAt: string;
  sourceFreshnessStatus: string;
};

export const officialDestinationLookupDisclaimer =
  "Google Places is used only for navigation context after an official election source establishes the destination. This helper does not identify, assign, or verify your official polling booth.";

const lookupInputSchema = z
  .object({
    recordId: z
      .string()
      .trim()
      .min(3)
      .max(80)
      .regex(/^[a-z0-9-]+$/),
    destinationLabel: z.string().trim().min(3).max(120),
    destinationAddress: z.string().trim().min(8).max(220),
    sourceUrl: z.string().url(),
  })
  .strict();

const placesSearchResponseSchema = z
  .object({
    places: z
      .array(
        z
          .object({
            id: z.string().optional(),
            displayName: z
              .object({
                text: z.string().trim().min(1).optional(),
              })
              .optional(),
            formattedAddress: z.string().trim().min(1).optional(),
            googleMapsUri: z.string().url().optional(),
          })
          .passthrough(),
      )
      .optional()
      .default([]),
  })
  .passthrough();

function normalizeOptionalValue(value: string | undefined) {
  const trimmed = value?.trim();

  if (!trimmed || trimmed.length === 0 || trimmed === "undefined" || trimmed === "null") {
    return null;
  }

  return trimmed;
}

const officialGroundingDestinations: OfficialGroundingDestinationRecord[] = [
  {
    recordId: "eci-headquarters",
    sourceResourceId: "eci-home",
    destinationLabel: "Election Commission of India headquarters",
    destinationAddress: "Nirvachan Sadan, Ashoka Road, New Delhi 110001, India",
    aliases: [
      "election commission office",
      "election commission of india office",
      "election commission of india headquarters",
      "eci office",
      "eci headquarters",
      "nirvachan sadan",
    ],
  },
];

export function resolveGoogleMapsApiKey() {
  return (
    normalizeOptionalValue(process.env.GOOGLE_MAPS_API_KEY) ??
    normalizeOptionalValue(process.env.GOOGLE_PLACES_API_KEY)
  );
}

function supportsGroundingMode(mode: AssistantMode) {
  return mode === "guide" || mode === "scenario";
}

function hasOfficialSourceCitation(response: AssistantResponse) {
  return response.citations.some((citation) => officialCitationPattern.test(citation.url));
}

function isLocationSensitiveQuestion(question: string) {
  return locationSensitivePattern.test(question);
}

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

function buildOfficialGroundingSource(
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

function resolveOfficialDestinationByRecordId(recordId: string) {
  return officialGroundingDestinations.find((destination) => destination.recordId === recordId);
}

export function getOfficialGroundingDestinationOptions(): OfficialGroundingDestinationOption[] {
  return officialGroundingDestinations.flatMap((destination) => {
    const resource = getOfficialResourceById(destination.sourceResourceId);

    if (!resource) {
      return [];
    }

    return [
      {
        recordId: destination.recordId,
        destinationLabel: destination.destinationLabel,
        destinationAddress: destination.destinationAddress,
        sourceLabel: resource.title,
        sourceUrl: resource.url,
        sourceLastCheckedAt: resource.lastCheckedAt,
        sourceFreshnessStatus: resource.freshness.status,
      },
    ];
  });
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

export async function lookupOfficialDestinationPlace(
  recordId: string,
  options: PollingPlaceLookupOptions = {},
) {
  const destination = resolveOfficialDestinationByRecordId(recordId);

  if (!destination) {
    return {
      officialSource: undefined,
      lookup: invalidInputResult(),
    };
  }

  const officialSource = buildOfficialGroundingSource(destination);

  if (!officialSource) {
    return {
      officialSource: undefined,
      lookup: invalidInputResult(),
    };
  }

  return {
    officialSource,
    lookup: await lookupPollingGuidancePlace(officialSource, options),
  };
}

function resolveOfficialDestinationSource(
  request: AssistantRequest,
  response: AssistantResponse,
): AssistantGroundingOfficialSource | undefined {
  const destination = officialGroundingDestinations.find(
    (candidate) =>
      questionReferencesOfficialDestination(request.question, candidate) &&
      responseCitesOfficialResource(response, candidate),
  );

  if (!destination) {
    return undefined;
  }

  return buildOfficialGroundingSource(destination);
}

export function resolvePollingGroundingPolicy(
  request: AssistantRequest,
  mode: AssistantMode,
  response?: AssistantResponse,
): PollingGroundingPolicy {
  const isSupportedMode = supportsGroundingMode(mode);
  const hasLocationSignal = isLocationSensitiveQuestion(request.question);
  const hasSourceLinkage = response ? hasOfficialSourceCitation(response) : false;
  const officialSource = response ? resolveOfficialDestinationSource(request, response) : undefined;
  const shouldReport = isSupportedMode && hasLocationSignal && hasSourceLinkage;
  const allowed = shouldReport && officialSource !== undefined;

  return {
    allowed,
    required: hasLocationSignal && requiredGroundingPattern.test(request.question),
    shouldReport,
    officialSource,
  };
}

function buildPlacesTextQuery(input: z.infer<typeof lookupInputSchema>) {
  return [input.destinationLabel, input.destinationAddress].join(", ");
}

function invalidInputResult(): PollingPlaceLookupResult {
  return { status: "invalid_input" };
}

function unavailableResult(): PollingPlaceLookupResult {
  return { status: "unavailable" };
}

function notConfiguredResult(): PollingPlaceLookupResult {
  return { status: "not_configured" };
}

function resolvePollingLookupInput(officialSource: AssistantGroundingOfficialSource) {
  return lookupInputSchema.safeParse({
    recordId: officialSource.recordId,
    destinationLabel: officialSource.destinationLabel,
    destinationAddress: officialSource.destinationAddress,
    sourceUrl: officialSource.url,
  });
}

function resolvePlacesApiKey(options: PollingPlaceLookupOptions) {
  return options.apiKey ?? resolveGoogleMapsApiKey();
}

async function fetchPlacesSearchResponse(
  fetchImpl: typeof fetch,
  apiKey: string,
  textQuery: string,
  timeoutMs: number,
) {
  try {
    return await fetchWithTimeout(
      fetchImpl,
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.googleMapsUri",
        },
        body: JSON.stringify({
          textQuery,
          maxResultCount: 1,
        }),
      },
      timeoutMs,
    );
  } catch {
    return null;
  }
}

function parsePlaceLookupResponse(payload: unknown) {
  const parsedResponse = placesSearchResponseSchema.safeParse(payload);

  if (!parsedResponse.success) {
    return null;
  }

  const firstPlace = parsedResponse.data.places[0];
  const displayName = firstPlace?.displayName?.text;
  const formattedAddress = firstPlace?.formattedAddress;
  const googleMapsUri = firstPlace?.googleMapsUri;

  if (!displayName || !formattedAddress || !googleMapsUri) {
    return null;
  }

  return {
    placeId: firstPlace.id,
    displayName,
    formattedAddress,
    googleMapsUri,
  };
}

export async function lookupPollingGuidancePlace(
  officialSource: AssistantGroundingOfficialSource,
  options: PollingPlaceLookupOptions = {},
): Promise<PollingPlaceLookupResult> {
  const parsedInput = resolvePollingLookupInput(officialSource);

  if (!parsedInput.success) {
    return invalidInputResult();
  }

  const apiKey = resolvePlacesApiKey(options);

  if (!apiKey) {
    return notConfiguredResult();
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const textQuery = buildPlacesTextQuery(parsedInput.data);
  const response = await fetchPlacesSearchResponse(
    fetchImpl,
    apiKey,
    textQuery,
    options.timeoutMs ?? PLACES_FETCH_TIMEOUT_MS,
  );
  if (!response || !response.ok) {
    return unavailableResult();
  }

  const place = parsePlaceLookupResponse(await response.json());
  if (!place) {
    return unavailableResult();
  }

  return {
    status: "applied",
    place,
  };
}

export async function buildPollingGroundingMetadata(
  request: AssistantRequest,
  response: AssistantResponse,
  options?: PollingPlaceLookupOptions,
): Promise<AssistantGroundingMetadata | undefined> {
  const policy = resolvePollingGroundingPolicy(request, response.mode, response);

  if (!policy.shouldReport) {
    return undefined;
  }

  if (!policy.allowed || !policy.officialSource) {
    return {
      provider: "google_places",
      required: policy.required,
      status: "not_allowed",
    };
  }

  const lookup = await lookupPollingGuidancePlace(policy.officialSource, options);

  return {
    provider: "google_places",
    required: policy.required,
    status: lookup.status,
    officialSource: policy.officialSource,
    place: lookup.place,
  };
}
