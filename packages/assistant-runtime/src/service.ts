import {
  maybeEnhanceAssistantResponse,
  type AssistantFunctionToolset,
  type GeminiGenerateText,
} from "./gemini";
import type { GeminiRuntimeConfig } from "./runtime";
import type { AssistantRequest, AssistantResponse } from "./types";
import type { CostTracker } from "./cost-tracker";
import type { GeminiModelAvailabilityService } from "./gemini-model-availability";

function normalizeAssistantRequest(requestOrQuestion: AssistantRequest | string): AssistantRequest {
  if (typeof requestOrQuestion === "string") {
    return {
      contractVersion: "1",
      question: requestOrQuestion,
    };
  }

  return requestOrQuestion;
}

export function buildAssistantReply(
  requestOrQuestion: AssistantRequest | string,
  buildBaseAssistantResponse: (requestOrQuestion: AssistantRequest | string) => AssistantResponse,
  options?: {
    config?: GeminiRuntimeConfig;
    generateText?: GeminiGenerateText;
    availabilityService?: GeminiModelAvailabilityService;
    costTracker?: CostTracker;
    functionToolset?: AssistantFunctionToolset;
  },
) {
  const request = normalizeAssistantRequest(requestOrQuestion);
  const base = buildBaseAssistantResponse(request);

  if (base.mode === "refusal") {
    return Promise.resolve(base);
  }

  return maybeEnhanceAssistantResponse(request.question, base, {
    ...options,
    requestContext: request,
  });
}
