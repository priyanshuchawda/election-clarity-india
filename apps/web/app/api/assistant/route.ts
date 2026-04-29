import { NextResponse } from "next/server";

import { buildAssistantReply } from "@/lib/assistant/service";
import {
  assertAssistantRateLimit,
  readAndValidateAssistantRequest,
  sanitizeAssistantError,
} from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import {
  buildAssistantTelemetryEvent,
  logAssistantTelemetry,
} from "@/lib/observability/assistant-telemetry";
import { assertValidAppCheckToken } from "@/lib/security/app-check";
import { assertAllowedOrigin } from "@/lib/security/request-origin";
import { buildApiPreflightHeaders, buildApiResponseHeaders } from "@/lib/security/response-headers";
import { logSecurityFailure, auditAssistantResponse } from "@/lib/security/audit";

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
    const rateLimitHeaders = await assertAssistantRateLimit(request);
    const payload = await readAndValidateAssistantRequest(request);
    const response = await buildAssistantReply(payload);
    logAssistantTelemetry(buildAssistantTelemetryEvent(payload.question, response, { requestId }));
    auditAssistantResponse(request, response, payload.question, requestId);

    return NextResponse.json(response, {
      headers: buildApiResponseHeaders(request, withRequestIdHeader(rateLimitHeaders, requestId)),
    });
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
