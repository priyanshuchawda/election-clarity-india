import { NextResponse } from "next/server";
import { z } from "zod";

import {
  assertPublicApiRateLimit,
  readBoundedJsonBody,
  sanitizeAssistantError,
} from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import {
  getOfficialDestinationFallbackLinks,
  getOfficialGroundingDestinationOptions,
  lookupOfficialDestinationPlace,
  officialDestinationLookupDisclaimer,
  resolveOfficialDestinationByQuery,
} from "@/lib/google-services/maps-places";
import { assertValidAppCheckToken } from "@/lib/security/app-check";
import { logSecurityFailure } from "@/lib/security/audit";
import { assertAllowedOrigin } from "@/lib/security/request-origin";
import { buildApiPreflightHeaders, buildApiResponseHeaders } from "@/lib/security/response-headers";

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

function createRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `req-${crypto.randomUUID()}`;
  }

  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function withRequestIdHeader(headers: HeadersInit | undefined, requestId: string) {
  const nextHeaders = new Headers(headers);
  nextHeaders.set("x-request-id", requestId);

  return nextHeaders;
}

function buildErrorResponse(request: Request, error: unknown, requestId: string) {
  const publicError = sanitizeAssistantError(error);

  logSecurityFailure(request, error, requestId);

  return NextResponse.json(
    {
      code: publicError.code,
      error: publicError.message,
      requestId,
    },
    {
      status: publicError.statusCode,
      headers: buildApiResponseHeaders(
        request,
        withRequestIdHeader(publicError.headers, requestId),
      ),
    },
  );
}

export async function POST(request: Request) {
  const requestId = createRequestId();

  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);
    await assertValidAppCheckToken(request);
    const rateLimitHeaders = await assertPublicApiRateLimit(request);

    const body = requestSchema.parse(await readBoundedJsonBody(request));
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
      return NextResponse.json(
        {
          code: "invalid_destination",
          error: "Official destination record is not available.",
          requestId,
          provider: "google_places",
          status: "invalid_input",
          disclaimer: officialDestinationLookupDisclaimer,
          fallbackLinks: getOfficialDestinationFallbackLinks(),
        },
        {
          status: 400,
          headers: buildApiResponseHeaders(
            request,
            withRequestIdHeader(rateLimitHeaders, requestId),
          ),
        },
      );
    }

    const { officialSource, lookup } = await lookupOfficialDestinationPlace(destination.recordId);

    return NextResponse.json(
      {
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
      {
        headers: buildApiResponseHeaders(request, withRequestIdHeader(rateLimitHeaders, requestId)),
      },
    );
  } catch (error) {
    return buildErrorResponse(request, error, requestId);
  }
}

export async function OPTIONS(request: Request) {
  const requestId = createRequestId();

  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);

    return new NextResponse(null, {
      status: 204,
      headers: withRequestIdHeader(buildApiPreflightHeaders(request), requestId),
    });
  } catch (error) {
    return buildErrorResponse(request, error, requestId);
  }
}
