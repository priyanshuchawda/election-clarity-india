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
  jurisdiction: string;
  purpose: string;
  aliases: string[];
};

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
    jurisdiction: "India",
    purpose:
      "National election-process help, official ECI service escalation, and commission-level references.",
    aliases: [
      "election commission office",
      "election commission of india office",
      "election commission of india headquarters",
      "eci office",
      "eci headquarters",
      "nirvachan sadan",
      "india",
      "national",
    ],
  },
  {
    recordId: "ceo-maharashtra-office",
    sourceResourceId: "ceo-maharashtra",
    destinationLabel: "Chief Electoral Officer, Maharashtra office",
    destinationAddress:
      "Chief Electoral Officer Maharashtra, Mantralaya, Mumbai, Maharashtra, India",
    jurisdiction: "Maharashtra",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Maharashtra election notices.",
    aliases: ["maharashtra", "mumbai", "ceo maharashtra", "chief electoral officer maharashtra"],
  },
  {
    recordId: "ceo-delhi-office",
    sourceResourceId: "ceo-delhi",
    destinationLabel: "Chief Electoral Officer, Delhi office",
    destinationAddress: "Chief Electoral Officer Delhi, Delhi, India",
    jurisdiction: "Delhi",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Delhi election notices.",
    aliases: ["delhi", "nct delhi", "ceo delhi", "chief electoral officer delhi"],
  },
  {
    recordId: "ceo-karnataka-office",
    sourceResourceId: "ceo-karnataka",
    destinationLabel: "Chief Electoral Officer, Karnataka office",
    destinationAddress:
      "Chief Electoral Officer Karnataka, Nirvachana Nilaya, Sheshadri Road, Bengaluru, Karnataka, India",
    jurisdiction: "Karnataka",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Karnataka election notices.",
    aliases: [
      "karnataka",
      "bengaluru",
      "bangalore",
      "ceo karnataka",
      "chief electoral officer karnataka",
    ],
  },
  {
    recordId: "ceo-tamil-nadu-office",
    sourceResourceId: "ceo-tamil-nadu",
    destinationLabel: "Chief Electoral Officer, Tamil Nadu office",
    destinationAddress:
      "Chief Electoral Officer Tamil Nadu, Secretariat, Fort St. George, Chennai, Tamil Nadu, India",
    jurisdiction: "Tamil Nadu",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Tamil Nadu election notices.",
    aliases: [
      "tamil nadu",
      "tn",
      "chennai",
      "ceo tamil nadu",
      "chief electoral officer tamil nadu",
    ],
  },
  {
    recordId: "ceo-uttar-pradesh-office",
    sourceResourceId: "ceo-uttar-pradesh",
    destinationLabel: "Chief Electoral Officer, Uttar Pradesh office",
    destinationAddress: "Chief Electoral Officer Uttar Pradesh, Lucknow, Uttar Pradesh, India",
    jurisdiction: "Uttar Pradesh",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Uttar Pradesh election notices.",
    aliases: [
      "uttar pradesh",
      "up",
      "lucknow",
      "ceo uttar pradesh",
      "chief electoral officer uttar pradesh",
    ],
  },
  {
    recordId: "ceo-west-bengal-office",
    sourceResourceId: "ceo-west-bengal",
    destinationLabel: "Chief Electoral Officer, West Bengal office",
    destinationAddress: "Chief Electoral Officer West Bengal, Kolkata, West Bengal, India",
    jurisdiction: "West Bengal",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and West Bengal election notices.",
    aliases: [
      "west bengal",
      "bengal",
      "kolkata",
      "ceo west bengal",
      "chief electoral officer west bengal",
    ],
  },
  {
    recordId: "ceo-kerala-office",
    sourceResourceId: "ceo-kerala",
    destinationLabel: "Chief Electoral Officer, Kerala office",
    destinationAddress:
      "Election Department, Kerala Legislative Complex, Vikas Bhavan P.O., Thiruvananthapuram, Kerala 695033, India",
    jurisdiction: "Kerala",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Kerala election notices.",
    aliases: [
      "kerala",
      "thiruvananthapuram",
      "trivandrum",
      "ceo kerala",
      "chief electoral officer kerala",
    ],
  },
  {
    recordId: "ceo-gujarat-office",
    sourceResourceId: "ceo-gujarat",
    destinationLabel: "Chief Electoral Officer, Gujarat office",
    destinationAddress: "Chief Electoral Officer Gujarat, Gandhinagar, Gujarat, India",
    jurisdiction: "Gujarat",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Gujarat election notices.",
    aliases: ["gujarat", "gandhinagar", "ceo gujarat", "chief electoral officer gujarat"],
  },
  {
    recordId: "ceo-rajasthan-office",
    sourceResourceId: "ceo-rajasthan",
    destinationLabel: "Chief Electoral Officer, Rajasthan office",
    destinationAddress: "Chief Electoral Officer Rajasthan, Jaipur, Rajasthan, India",
    jurisdiction: "Rajasthan",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Rajasthan election notices.",
    aliases: ["rajasthan", "jaipur", "ceo rajasthan", "chief electoral officer rajasthan"],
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

function resolveOfficialDestinationOption(destination: OfficialGroundingDestinationRecord) {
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
