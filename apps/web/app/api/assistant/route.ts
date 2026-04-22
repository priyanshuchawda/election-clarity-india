import { NextResponse } from "next/server";

import { buildAssistantReply } from "@/lib/assistant/service";
import {
  assertAssistantRateLimit,
  readBoundedJsonBody,
  sanitizeAssistantError,
} from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import {
  buildAssistantTelemetryEvent,
  logAssistantTelemetry,
} from "@/lib/observability/assistant-telemetry";
import { parseAssistantRequest } from "@/lib/assistant/contracts";
import { assertAllowedOrigin } from "@/lib/security/request-origin";

export async function POST(request: Request) {
  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);
    assertAssistantRateLimit(request);
    const payload = parseAssistantRequest(await readBoundedJsonBody(request));
    const response = await buildAssistantReply(payload.question);
    logAssistantTelemetry(buildAssistantTelemetryEvent(payload.question, response));

    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const publicError = sanitizeAssistantError(error);

    return NextResponse.json(
      {
        code: publicError.code,
        error: publicError.message,
      },
      {
        status: publicError.statusCode,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  }
}
