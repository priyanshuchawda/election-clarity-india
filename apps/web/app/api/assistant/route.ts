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

function buildErrorResponse(request: Request, error: unknown) {
  const publicError = sanitizeAssistantError(error);

  logSecurityFailure(request, error);

  return NextResponse.json(
    {
      code: publicError.code,
      error: publicError.message,
    },
    {
      status: publicError.statusCode,
      headers: buildApiResponseHeaders(request, publicError.headers),
    },
  );
}

export async function POST(request: Request) {
  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);
    await assertValidAppCheckToken(request);
    const rateLimitHeaders = await assertAssistantRateLimit(request);
    const payload = await readAndValidateAssistantRequest(request);
    const response = await buildAssistantReply(payload);
    logAssistantTelemetry(buildAssistantTelemetryEvent(payload.question, response));
    auditAssistantResponse(request, response, payload.question);

    return NextResponse.json(response, {
      headers: buildApiResponseHeaders(request, rateLimitHeaders),
    });
  } catch (error) {
    return buildErrorResponse(request, error);
  }
}

export async function OPTIONS(request: Request) {
  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);

    return new NextResponse(null, {
      status: 204,
      headers: buildApiPreflightHeaders(request),
    });
  } catch (error) {
    return buildErrorResponse(request, error);
  }
}
