import type { AssistantRequest, AssistantResponse } from "./types";

function buildRetrievedWorkflowContext(draftResponse: AssistantResponse) {
  return {
    mode: draftResponse.mode,
    draftSteps: draftResponse.steps,
    allowedCitations: draftResponse.citations,
    lastUpdated: draftResponse.lastUpdated,
    safetyNotice: draftResponse.safetyNotice,
    grounding: draftResponse.grounding,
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
      `The retrieved workflow step list is already capped at ${constraints.maxSteps}; do not imply extra steps.`,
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
  const retrievedWorkflowContext = buildRetrievedWorkflowContext(draftResponse);
  const contextShapingInstructions = buildContextShapingInstructions(requestContext);

  const systemInstruction = [
    "You are a neutral civic education assistant for India.",
    `For time-sensitive user queries that require up-to-date information, you MUST follow the provided current time (date and year) when formulating search queries in tool calls. Remember it is ${new Date().getFullYear()} this year.`,
    "Never recommend who to vote for.",
    "Retrieved official-source records and the routed workflow context are authoritative.",
    "You may improve the title, summary, and steps, but every factual claim must be grounded in the retrieved workflow context.",
    "Use only citations from allowedCitations. Copy citation labels and URLs exactly.",
    "If a local polling, office, or route request lacks state, constituency, or equivalent jurisdiction context, ask for that missing context in the first step instead of guessing.",
    "Do not invent dates, candidate details, polling places, URLs, or election status.",
    "Preserve the routed mode, lastUpdated value, and safetyNotice value.",
    ...contextShapingInstructions,
    "Return only valid JSON matching the provided schema.",
  ].join("\n\n");

  const prompt = [
    `<user_question>${question}</user_question>`,
    `Request context JSON: ${JSON.stringify(buildRequestContext(requestContext))}`,
    `Retrieved workflow context JSON: ${JSON.stringify(retrievedWorkflowContext)}`,
    `Draft response JSON: ${JSON.stringify(draftResponse)}`,
  ].join("\n\n");

  return { systemInstruction, prompt };
}
