import { NextResponse } from "next/server";

import { assertAssistantRateLimit, assertPublicApiRateLimit } from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import { assertValidAppCheckToken } from "@/lib/security/app-check";
import { assertAllowedOrigin } from "@/lib/security/request-origin";
import { buildApiPreflightHeaders, buildApiResponseHeaders } from "@/lib/security/response-headers";

import { buildPublicApiErrorResponse } from "./error-response";
import { createRequestId, withRequestIdHeader } from "./request-id";
import type {
  PublicApiRateLimit,
  PublicApiRouteOptions,
  PublicApiRouteResult,
} from "./route-types";

async function applyRateLimit(rateLimit: PublicApiRateLimit | undefined, request: Request) {
  if (rateLimit === "assistant") {
    return assertAssistantRateLimit(request);
  }

  if (rateLimit === "public") {
    return assertPublicApiRateLimit(request);
  }

  return {};
}

function toResponse(request: Request, requestId: string, result: PublicApiRouteResult) {
  if (result instanceof Response) {
    return result;
  }

  return NextResponse.json(result.body, {
    status: result.status,
    headers: buildApiResponseHeaders(request, withRequestIdHeader(result.headers, requestId)),
  });
}

export function withPublicApiRoute<TBody = undefined>({
  handler,
  parseBody,
  rateLimit,
  requireAppCheck = false,
}: PublicApiRouteOptions<TBody>) {
  return async function publicApiRoute(request: Request) {
    const requestId = createRequestId();

    try {
      getValidatedRuntimeEnvironment();
      assertAllowedOrigin(request);

      if (requireAppCheck) {
        await assertValidAppCheckToken(request);
      }

      const rateLimitHeaders = await applyRateLimit(rateLimit, request);
      const body = parseBody ? await parseBody(request) : (undefined as TBody);
      const result = await handler({ request, body, requestId, rateLimitHeaders });

      return toResponse(request, requestId, result);
    } catch (error) {
      return buildPublicApiErrorResponse(request, error, requestId);
    }
  };
}

export function withPublicOptionsRoute() {
  return async function publicOptionsRoute(request: Request) {
    const requestId = createRequestId();

    try {
      getValidatedRuntimeEnvironment();
      assertAllowedOrigin(request);

      return new NextResponse(null, {
        status: 204,
        headers: withRequestIdHeader(buildApiPreflightHeaders(request), requestId),
      });
    } catch (error) {
      return buildPublicApiErrorResponse(request, error, requestId);
    }
  };
}
