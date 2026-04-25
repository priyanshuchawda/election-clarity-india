import {
  maybeEnhanceAssistantResponse as enhanceAssistantResponse,
  resetAssistantRuntime,
  type GeminiResult,
  type GeminiGenerateText,
} from "@assistant-runtime";

import { getGeminiRuntimeConfig, type GeminiRuntimeConfig } from "@/lib/ai/runtime";
import type { AssistantResponse } from "@/lib/ai/types";

export type { GeminiGenerateText, GeminiResult } from "@assistant-runtime";

export { resetAssistantRuntime };

export function isGeminiConfigured() {
  return getGeminiRuntimeConfig().apiKey.length > 0;
}

export async function maybeEnhanceAssistantResponse(
  question: string,
  draftResponse: AssistantResponse,
  options?: {
    config?: GeminiRuntimeConfig;
    generateText?: GeminiGenerateText;
  },
) {
  return enhanceAssistantResponse(question, draftResponse, {
    ...options,
    config: options?.config ?? getGeminiRuntimeConfig(),
  });
}
