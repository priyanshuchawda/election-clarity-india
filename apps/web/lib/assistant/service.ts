import { buildAssistantReply as buildRuntimeAssistantReply } from "@assistant-runtime";

import { buildBaseAssistantResponse } from "@/lib/assistant/content";
import { getGeminiRuntimeConfig } from "@/lib/ai/runtime";

export async function buildAssistantReply(question: string) {
  return buildRuntimeAssistantReply(question, buildBaseAssistantResponse, {
    config: getGeminiRuntimeConfig(),
  });
}
