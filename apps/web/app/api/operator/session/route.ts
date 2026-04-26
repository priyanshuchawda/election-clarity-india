import { NextResponse } from "next/server";

import { assertOperatorRateLimit, sanitizeAssistantError } from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import { assertAllowedOrigin } from "@/lib/security/request-origin";
import { buildApiResponseHeaders } from "@/lib/security/response-headers";
import { requireAuthorizedOperator } from "@/lib/security/operator-auth";
import { logSecurityFailure } from "@/lib/security/audit";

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

function buildOperatorPreflightHeaders(request: Request) {
  const headers = buildApiResponseHeaders(request);
  headers.set("Access-Control-Allow-Headers", "authorization,content-type");
  headers.set("Access-Control-Allow-Methods", "OPTIONS, GET");
  headers.set("Access-Control-Max-Age", "600");

  return headers;
}

export async function GET(request: Request) {
  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);
    const rateLimitHeaders = await assertOperatorRateLimit(request);
    const operator = await requireAuthorizedOperator(request, {
      allowedRoles: ["operator", "admin"],
    });

    return NextResponse.json(
      {
        status: "ok",
        operator,
      },
      {
        headers: buildApiResponseHeaders(request, rateLimitHeaders),
      },
    );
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
      headers: buildOperatorPreflightHeaders(request),
    });
  } catch (error) {
    return buildErrorResponse(request, error);
  }
}
