import {
  maybeEnhanceAssistantResponse as enhanceAssistantResponse,
  type AssistantFunctionToolset,
  type GeminiGenerateText,
} from "@assistant-runtime";

import { getGeminiRuntimeConfig, type GeminiRuntimeConfig } from "@/lib/ai/runtime";
import type { AssistantResponse } from "@/lib/ai/types";
import type { CostTracker } from "@assistant-runtime/cost-tracker";
import type { GeminiModelAvailabilityService } from "@assistant-runtime/gemini-model-availability";

export type { GeminiGenerateText, GeminiResult } from "@assistant-runtime";

export function isGeminiConfigured() {
  return getGeminiRuntimeConfig().apiKey.length > 0;
}

export async function maybeEnhanceAssistantResponse(
  question: string,
  draftResponse: AssistantResponse,
  options?: {
    config?: GeminiRuntimeConfig;
    generateText?: GeminiGenerateText;
    availabilityService?: GeminiModelAvailabilityService;
    costTracker?: CostTracker;
    functionToolset?: AssistantFunctionToolset;
  },
) {
  return enhanceAssistantResponse(question, draftResponse, {
    ...options,
    config: options?.config ?? getGeminiRuntimeConfig(),
  });
}
