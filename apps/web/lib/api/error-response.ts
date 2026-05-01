import { NextResponse } from "next/server";

import { sanitizeAssistantError } from "@/lib/assistant/request-guards";
import { logSecurityFailure } from "@/lib/security/audit";
import { buildApiResponseHeaders } from "@/lib/security/response-headers";

import { withRequestIdHeader } from "./request-id";

export function buildPublicApiErrorResponse(request: Request, error: unknown, requestId: string) {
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
