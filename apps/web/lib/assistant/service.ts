import { maybeEnhanceAssistantResponse } from "@/lib/ai/gemini";
import { buildBaseAssistantResponse } from "@/lib/assistant/content";

export async function buildAssistantReply(question: string) {
  const base = buildBaseAssistantResponse(question);

  if (base.mode === "refusal") {
    return base;
  }

  return maybeEnhanceAssistantResponse(question, base);
}
