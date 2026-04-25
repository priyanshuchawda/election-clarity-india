import type { AssistantResponse } from "./types";

function buildDeterministicNarrationContext(draftResponse: AssistantResponse) {
  return {
    mode: draftResponse.mode,
    canonicalSteps: draftResponse.steps,
    citationLabels: draftResponse.citations.map((citation) => citation.label),
    citations: draftResponse.citations,
    lastUpdated: draftResponse.lastUpdated,
    safetyNotice: draftResponse.safetyNotice,
  };
}

export function buildAssistantPrompt(question: string, draftResponse: AssistantResponse) {
  const deterministicContext = buildDeterministicNarrationContext(draftResponse);

  return [
    "You are a neutral civic education assistant for India.",
    "Never recommend who to vote for.",
    "Deterministic context is authoritative. Never alter its factual meaning.",
    "Never add facts that are not already present in the deterministic context.",
    "You may improve readability, but mode, steps, citations, and lastUpdated must remain unchanged.",
    "Return only valid JSON matching the provided schema.",
    `Question: ${question}`,
    `Deterministic context JSON: ${JSON.stringify(deterministicContext)}`,
    `Draft response JSON: ${JSON.stringify(draftResponse)}`,
  ].join("\n\n");
}
