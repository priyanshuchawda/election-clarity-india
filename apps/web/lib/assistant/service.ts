import { buildAssistantReply as buildRuntimeAssistantReply } from "@assistant-runtime";

import type { AssistantRequest } from "@/lib/assistant/contracts";
import { buildBaseAssistantResponse } from "@/lib/assistant/content";
import { getGeminiRuntimeConfig } from "@/lib/ai/runtime";
import { ASSISTANT_FUNCTION_TOOLSET } from "@/lib/google-services/function-calling-tools";
import { buildPollingGroundingMetadata } from "@/lib/google-services/maps-places";

function normalizeAssistantRequest(requestOrQuestion: AssistantRequest | string): AssistantRequest {
  if (typeof requestOrQuestion === "string") {
    return {
      contractVersion: "1",
      question: requestOrQuestion,
    };
  }

  return requestOrQuestion;
}

export async function buildAssistantReply(requestOrQuestion: AssistantRequest | string) {
  const request = normalizeAssistantRequest(requestOrQuestion);
  const baseResponse = buildBaseAssistantResponse(request);
  const grounding = await buildPollingGroundingMetadata(request, baseResponse);
  const groundedBaseResponse = grounding ? { ...baseResponse, grounding } : baseResponse;

  return buildRuntimeAssistantReply(request, () => groundedBaseResponse, {
    config: getGeminiRuntimeConfig(),
    functionToolset: ASSISTANT_FUNCTION_TOOLSET,
  });
}
