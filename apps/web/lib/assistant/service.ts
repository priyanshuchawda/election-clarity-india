import { buildAssistantReply as buildRuntimeAssistantReply } from "@assistant-runtime";

import type { AssistantRequest } from "@/lib/assistant/contracts";
import { buildBaseAssistantResponse } from "@/lib/assistant/content";
import { getGeminiRuntimeConfig } from "@/lib/ai/runtime";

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

  return buildRuntimeAssistantReply(request.question, () => buildBaseAssistantResponse(request), {
    config: getGeminiRuntimeConfig(),
  });
}
