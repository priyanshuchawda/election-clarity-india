import { maybeEnhanceAssistantResponse, type GeminiGenerateText } from "./gemini";
import type { GeminiRuntimeConfig } from "./runtime";
import type { AssistantResponse } from "./types";

export function buildAssistantReply(
  question: string,
  buildBaseAssistantResponse: (question: string) => AssistantResponse,
  options?: {
    config?: GeminiRuntimeConfig;
    generateText?: GeminiGenerateText;
  },
) {
  const base = buildBaseAssistantResponse(question);

  if (base.mode === "refusal") {
    return Promise.resolve(base);
  }

  return maybeEnhanceAssistantResponse(question, base, options);
}
