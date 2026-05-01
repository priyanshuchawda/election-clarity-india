import { z } from "zod";

import { readBoundedJsonBody } from "@/lib/assistant/request-guards";
import { withPublicApiRoute, withPublicOptionsRoute } from "@/lib/api/public-route";
import {
  getOfficialDestinationFallbackLinks,
  getOfficialGroundingDestinationOptions,
  lookupOfficialDestinationPlace,
  officialDestinationLookupDisclaimer,
  resolveOfficialDestinationByQuery,
} from "@/lib/google-services/maps-places";

const requestSchema = z
  .object({
    recordId: z
      .string()
      .trim()
      .min(3)
      .max(80)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    query: z.string().trim().min(3).max(240).optional(),
  })
  .strict()
  .refine((value) => Boolean(value.recordId || value.query), {
    message: "Provide either recordId or query.",
    path: ["recordId"],
  });

export const POST = withPublicApiRoute({
  requireAppCheck: true,
  rateLimit: "public",
  parseBody: async (request) => requestSchema.parse(await readBoundedJsonBody(request)),
  handler: async ({ body, requestId, rateLimitHeaders }) => {
    const resolution = body.recordId
      ? {
          destination: getOfficialGroundingDestinationOptions().find(
            (option) => option.recordId === body.recordId,
          ),
          matchType: "exact_record" as const,
        }
      : resolveOfficialDestinationByQuery(body.query ?? "");
    const destination = resolution?.destination;

    if (!destination) {
      return {
        status: 400,
        headers: rateLimitHeaders,
        body: {
          code: "invalid_destination",
          error: "Official destination record is not available.",
          requestId,
          provider: "google_places",
          status: "invalid_input",
          disclaimer: officialDestinationLookupDisclaimer,
          fallbackLinks: getOfficialDestinationFallbackLinks(),
        },
      };
    }

    const { officialSource, lookup } = await lookupOfficialDestinationPlace(destination.recordId);

    return {
      headers: rateLimitHeaders,
      body: {
        requestId,
        provider: "google_places",
        status: lookup.status,
        match: {
          type: resolution.matchType,
          query: body.query,
          matchedAlias: "matchedAlias" in resolution ? resolution.matchedAlias : undefined,
        },
        disclaimer: officialDestinationLookupDisclaimer,
        officialSource,
        source: {
          label: destination.sourceLabel,
          url: destination.sourceUrl,
          lastCheckedAt: destination.sourceLastCheckedAt,
          freshnessStatus: destination.sourceFreshnessStatus,
        },
        destination: {
          recordId: destination.recordId,
          label: destination.destinationLabel,
          jurisdiction: destination.jurisdiction,
          purpose: destination.purpose,
          address: destination.destinationAddress,
        },
        place: lookup.place,
        fallbackLinks: getOfficialDestinationFallbackLinks(),
      },
    };
  },
});

export const OPTIONS = withPublicOptionsRoute();
