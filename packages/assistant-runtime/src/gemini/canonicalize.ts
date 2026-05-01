import { parseAssistantModelResponse } from "../schemas";
import type { AssistantResponse } from "../types";

function toCitationKey(url: string) {
  return url.trim().toLowerCase();
}

export function canonicalizeGroundedModelResponse(
  resultText: string,
  draftResponse: AssistantResponse,
) {
  const rawOutput = JSON.parse(resultText);
  const modelResponse = parseAssistantModelResponse(rawOutput);
  const allowedCitationsByUrl = new Map(
    draftResponse.citations.map((citation) => [toCitationKey(citation.url), citation]),
  );
  const canonicalCitations = modelResponse.citations.map((citation) => {
    const allowedCitation = allowedCitationsByUrl.get(toCitationKey(citation.url));

    if (!allowedCitation) {
      throw new Error("Assistant model response cited a source outside the retrieved records.");
    }

    return allowedCitation;
  });
  const uniqueCanonicalCitations = Array.from(
    new Map(canonicalCitations.map((citation) => [toCitationKey(citation.url), citation])).values(),
  );

  if (modelResponse.mode !== draftResponse.mode) {
    throw new Error("Assistant model response changed the routed mode.");
  }

  if (modelResponse.steps.some((step) => step.trim().length === 0)) {
    throw new Error("Assistant model response included an empty step.");
  }

  if (uniqueCanonicalCitations.length === 0) {
    throw new Error("Assistant model response did not cite retrieved official records.");
  }

  return parseAssistantModelResponse({
    ...modelResponse,
    mode: draftResponse.mode,
    citations: uniqueCanonicalCitations,
    lastUpdated: draftResponse.lastUpdated,
    safetyNotice: draftResponse.safetyNotice,
  });
}
