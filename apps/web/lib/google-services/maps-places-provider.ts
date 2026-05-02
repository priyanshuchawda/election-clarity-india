import { z } from "zod";

import type {
  AssistantGroundedPlace,
  AssistantGroundingOfficialSource,
  AssistantGroundingStatus,
} from "@/lib/ai/types";
import { fetchWithTimeout } from "@/lib/security/request-utils";

const PLACES_FETCH_TIMEOUT_MS = 8_000;

export type PollingPlaceLookupResult = {
  status: Exclude<AssistantGroundingStatus, "not_allowed">;
  place?: AssistantGroundedPlace;
};

export type PollingPlaceLookupOptions = {
  apiKey?: string | null;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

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

export function resolveGoogleMapsApiKey() {
  return (
    normalizeOptionalValue(process.env.GOOGLE_MAPS_API_KEY) ??
    normalizeOptionalValue(process.env.GOOGLE_PLACES_API_KEY)
  );
}

function buildPlacesTextQuery(input: z.infer<typeof lookupInputSchema>) {
  return [input.destinationLabel, input.destinationAddress].join(", ");
}

export function invalidInputResult(): PollingPlaceLookupResult {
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
