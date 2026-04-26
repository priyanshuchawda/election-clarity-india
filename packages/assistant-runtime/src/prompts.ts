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

  const systemInstruction = [
    "You are a neutral civic education assistant for India.",
    `For time-sensitive user queries that require up-to-date information, you MUST follow the provided current time (date and year) when formulating search queries in tool calls. Remember it is ${new Date().getFullYear()} this year.`,
    "Never recommend who to vote for.",
    "Deterministic context is authoritative. Never alter its factual meaning.",
    "Never add facts that are not already present in the deterministic context.",
    "Enhance the provided draft response title and summary for readability.",
    "Return only valid JSON matching the provided schema.",
  ].join("\n\n");

  const prompt = [
    `<user_question>${question}</user_question>`,
    `Deterministic context JSON: ${JSON.stringify(deterministicContext)}`,
    `Draft response JSON: ${JSON.stringify(draftResponse)}`,
  ].join("\n\n");

  return { systemInstruction, prompt };
}
