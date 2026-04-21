import { NextResponse } from "next/server";

import { buildAssistantReply } from "@/lib/assistant/service";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import { buildAssistantTelemetryEvent, logAssistantTelemetry } from "@/lib/observability/assistant-telemetry";
import { parseAssistantRequest } from "@/lib/assistant/contracts";

export async function POST(request: Request) {
  try {
    getValidatedRuntimeEnvironment();
    const payload = parseAssistantRequest(await request.json());
    const response = await buildAssistantReply(payload.question);
    logAssistantTelemetry(buildAssistantTelemetryEvent(payload.question, response));

    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to process request.",
      },
      { status: 400 },
    );
  }
}
