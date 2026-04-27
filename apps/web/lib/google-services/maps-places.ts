import { z } from "zod";

import type {
  AssistantGroundedPlace,
  AssistantGroundingMetadata,
  AssistantGroundingStatus,
  AssistantMode,
  AssistantRequest,
  AssistantResponse,
} from "@/lib/ai/types";

const locationSensitivePattern =
  /(polling station|polling booth|polling location|polling office|booth|where.*vote|where.*poll|election office|nearest election office|directions|navigate|route|location)/i;
const requiredGroundingPattern =
  /(where is|where can i|nearest|how do i reach|get there|directions|navigate|route)/i;
const officialCitationPattern =
  /(eci\.gov\.in|voters\.eci\.gov\.in|electoralsearch\.eci\.gov\.in)/i;
const sanitizeQueryTextPattern = /[^a-zA-Z0-9\s,.'()-]/g;

type PollingGroundingPolicy = {
  allowed: boolean;
  required: boolean;
};

type PollingPlaceLookupResult = {
  status: Exclude<AssistantGroundingStatus, "not_allowed">;
  place?: AssistantGroundedPlace;
};

type PollingPlaceLookupOptions = {
  apiKey?: string | null;
  fetchImpl?: typeof fetch;
};

const lookupInputSchema = z
  .object({
    question: z.string().trim().min(12).max(300),
    stateOrUt: z
      .string()
      .trim()
      .min(2)
      .max(64)
      .regex(/^[a-zA-Z0-9\s,.'()-]+$/)
      .optional(),
    constituency: z
      .string()
      .trim()
      .min(2)
      .max(64)
      .regex(/^[a-zA-Z0-9\s,.'()-]+$/)
      .optional(),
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

export function resolvePollingGroundingPolicy(
  request: AssistantRequest,
  mode: AssistantMode,
  response?: AssistantResponse,
): PollingGroundingPolicy {
  const isSupportedMode = supportsGroundingMode(mode);
  const hasLocationSignal = isLocationSensitiveQuestion(request.question);
  const hasSourceLinkage = response ? hasOfficialSourceCitation(response) : true;
  const allowed = isSupportedMode && hasLocationSignal && hasSourceLinkage;

  return {
    allowed,
    required: allowed && requiredGroundingPattern.test(request.question),
  };
}

function buildPlacesTextQuery(input: z.infer<typeof lookupInputSchema>) {
  const normalizedQuestion = input.question
    .replace(sanitizeQueryTextPattern, " ")
    .replace(/\s+/g, " ")
    .trim();

  const pollingHint = /polling|booth|vote/i.test(normalizedQuestion) ? null : "polling station";

  return [normalizedQuestion, pollingHint, input.constituency, input.stateOrUt, "India"]
    .filter((value): value is string => Boolean(value))
    .join(", ");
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

function resolvePollingLookupInput(request: AssistantRequest) {
  return lookupInputSchema.safeParse({
    question: request.question,
    stateOrUt: request.timelineContext?.stateOrUt,
    constituency: request.timelineContext?.constituency,
  });
}

function resolvePlacesApiKey(options: PollingPlaceLookupOptions) {
  return options.apiKey ?? resolveGoogleMapsApiKey();
}

async function fetchPlacesSearchResponse(
  fetchImpl: typeof fetch,
  apiKey: string,
  textQuery: string,
) {
  try {
    return await fetchImpl("https://places.googleapis.com/v1/places:searchText", {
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
    });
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
  request: AssistantRequest,
  options: PollingPlaceLookupOptions = {},
): Promise<PollingPlaceLookupResult> {
  const parsedInput = resolvePollingLookupInput(request);

  if (!parsedInput.success) {
    return invalidInputResult();
  }

  const apiKey = resolvePlacesApiKey(options);

  if (!apiKey) {
    return notConfiguredResult();
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const textQuery = buildPlacesTextQuery(parsedInput.data);
  const response = await fetchPlacesSearchResponse(fetchImpl, apiKey, textQuery);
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

  if (!policy.allowed) {
    return undefined;
  }

  const lookup = await lookupPollingGuidancePlace(request, options);

  return {
    provider: "google_places",
    required: policy.required,
    status: lookup.status,
    place: lookup.place,
  };
}
