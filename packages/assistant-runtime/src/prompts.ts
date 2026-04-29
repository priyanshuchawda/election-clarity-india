import type { AssistantRequest, AssistantResponse } from "./types";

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

function buildRequestContext(requestContext: AssistantRequest | undefined) {
  if (!requestContext) {
    return null;
  }

  return {
    intent: requestContext.intent,
    timelineContext: requestContext.timelineContext,
    userConstraints: requestContext.userConstraints,
    recentConversation: requestContext.conversationHistory?.slice(-4),
  };
}

function buildContextShapingInstructions(requestContext: AssistantRequest | undefined) {
  const constraints = requestContext?.userConstraints;
  const instructions: string[] = [];

  if (constraints?.language) {
    instructions.push(
      `Write the title and summary for the user's preferred language: ${constraints.language}.`,
    );
  }

  if (constraints?.responseStyle) {
    instructions.push(`Use a ${constraints.responseStyle} response style for title and summary.`);
  }

  if (constraints?.maxSteps) {
    instructions.push(
      `The deterministic step list is already capped at ${constraints.maxSteps}; do not imply extra steps.`,
    );
  }

  if (constraints?.accessibilityNeeds?.length) {
    instructions.push(
      `Make title and summary accessible for: ${constraints.accessibilityNeeds.join(", ")}.`,
    );
  }

  if (requestContext?.conversationHistory?.length) {
    instructions.push(
      "Use recent conversation only to resolve context; do not invent facts from it.",
    );
  }

  return instructions;
}

export function buildAssistantPrompt(
  question: string,
  draftResponse: AssistantResponse,
  requestContext?: AssistantRequest,
) {
  const deterministicContext = buildDeterministicNarrationContext(draftResponse);
  const contextShapingInstructions = buildContextShapingInstructions(requestContext);

  const systemInstruction = [
    "You are a neutral civic education assistant for India.",
    `For time-sensitive user queries that require up-to-date information, you MUST follow the provided current time (date and year) when formulating search queries in tool calls. Remember it is ${new Date().getFullYear()} this year.`,
    "Never recommend who to vote for.",
    "Deterministic context is authoritative. Never alter its factual meaning.",
    "Never add facts that are not already present in the deterministic context.",
    "Enhance the provided draft response title and summary for readability.",
    ...contextShapingInstructions,
    "Return only valid JSON matching the provided schema.",
  ].join("\n\n");

  const prompt = [
    `<user_question>${question}</user_question>`,
    `Request context JSON: ${JSON.stringify(buildRequestContext(requestContext))}`,
    `Deterministic context JSON: ${JSON.stringify(deterministicContext)}`,
    `Draft response JSON: ${JSON.stringify(draftResponse)}`,
  ].join("\n\n");

  return { systemInstruction, prompt };
}
