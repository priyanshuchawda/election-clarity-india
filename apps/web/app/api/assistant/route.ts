import { buildAssistantReply } from "@/lib/assistant/service";
import { readAndValidateAssistantRequest } from "@/lib/assistant/request-guards";
import { withPublicApiRoute, withPublicOptionsRoute } from "@/lib/api/public-route";
import {
  buildAssistantTelemetryEvent,
  logAssistantTelemetry,
} from "@/lib/observability/assistant-telemetry";
import { auditAssistantResponse } from "@/lib/security/audit";

export const POST = withPublicApiRoute({
  requireAppCheck: true,
  rateLimit: "assistant",
  parseBody: readAndValidateAssistantRequest,
  handler: async ({ request, body: payload, requestId, rateLimitHeaders }) => {
    const response = await buildAssistantReply(payload);
    logAssistantTelemetry(buildAssistantTelemetryEvent(payload.question, response, { requestId }));
    auditAssistantResponse(request, response, payload.question, requestId);

    return { body: response, headers: rateLimitHeaders };
  },
});

export const OPTIONS = withPublicOptionsRoute();
