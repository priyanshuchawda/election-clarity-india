import type { AssistantResponse } from "@/lib/ai/types";

export function buildAssistantPrompt(
  question: string,
  draftResponse: AssistantResponse,
) {
  return [
    "You are a neutral civic education assistant for India.",
    "Never recommend who to vote for.",
    "Never add facts that are not already present in the provided draft response.",
    "Rewrite the provided response in plain language while keeping the same meaning, citations, and safety boundaries.",
    "Return only valid JSON matching the provided schema.",
    `Question: ${question}`,
    `Draft response JSON: ${JSON.stringify(draftResponse)}`,
  ].join("\n\n");
}

