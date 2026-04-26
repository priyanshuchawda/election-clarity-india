import { maybeEnhanceAssistantResponse, type GeminiGenerateText } from "./gemini";
import type { GeminiRuntimeConfig } from "./runtime";
import type { AssistantResponse } from "./types";
import type { CostTracker } from "./cost-tracker";
import type { GeminiModelAvailabilityService } from "./gemini-model-availability";

export function buildAssistantReply(
  question: string,
  buildBaseAssistantResponse: (question: string) => AssistantResponse,
  options?: {
    config?: GeminiRuntimeConfig;
    generateText?: GeminiGenerateText;
    availabilityService?: GeminiModelAvailabilityService;
    costTracker?: CostTracker;
  },
) {
  const base = buildBaseAssistantResponse(question);

  if (base.mode === "refusal") {
    return Promise.resolve(base);
  }

  return maybeEnhanceAssistantResponse(question, base, options);
}
