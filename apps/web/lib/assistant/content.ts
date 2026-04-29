import type { AssistantRequest, AssistantResponse } from "@/lib/ai/types";
import { getOfficialElectionDataset, getOfficialResourceById } from "@/lib/election/source-service";
import { classifyQuestion } from "@/lib/safety/classifier";
import {
  buildDeterministicAssistantDecision,
  getAssistantMode,
} from "@/lib/assistant/decision-engine";

export { getAssistantMode };

export function getSharedAssistantCitations() {
  return ["voters-portal", "eci-home"]
    .map((resourceId) => getOfficialResourceById(resourceId))
    .filter((resource) => resource !== undefined)
    .map((resource) => ({
      label: resource.title,
      url: resource.url,
    }));
}

function getSafetyRedirectCitations() {
  return ["voters-portal", "eci-home", "candidate-affidavit"]
    .map((resourceId) => getOfficialResourceById(resourceId))
    .filter((resource) => resource !== undefined)
    .map((resource) => ({
      label: resource.title,
      url: resource.url,
    }));
}

function buildRefusalSourceConfidence(citations: ReturnType<typeof getSafetyRedirectCitations>) {
  return {
    status: "generic" as const,
    label: "Generic safety redirect",
    detail:
      "The assistant refused a political recommendation and redirected to neutral official records.",
    citationUrls: citations.map((citation) => citation.url),
  };
}

function normalizeAssistantRequest(requestOrQuestion: AssistantRequest | string): AssistantRequest {
  if (typeof requestOrQuestion === "string") {
    return {
      contractVersion: "1",
      question: requestOrQuestion,
    };
  }

  return requestOrQuestion;
}

function isContextualSafetyFollowUp(question: string) {
  const normalizedQuestion = question.toLowerCase();

  return /\b(that|it|same|previous|above|continue|rewrite|translate|make it|more persuasive|more convincing)\b/.test(
    normalizedQuestion,
  );
}

function buildSafetyClassificationInput(request: AssistantRequest) {
  const directSafety = classifyQuestion(request.question);

  if (directSafety.refusal || !isContextualSafetyFollowUp(request.question)) {
    return request.question;
  }

  const recentHistory = request.conversationHistory
    ?.slice(-4)
    .map((turn) => turn.message)
    .join(" ");

  return [recentHistory, request.question].filter(Boolean).join(" ");
}

export function buildBaseAssistantResponse(
  requestOrQuestion: AssistantRequest | string,
): AssistantResponse {
  const request = normalizeAssistantRequest(requestOrQuestion);
  const officialElectionDataset = getOfficialElectionDataset();
  const safety = classifyQuestion(buildSafetyClassificationInput(request));

  if (safety.refusal) {
    const citations = getSafetyRedirectCitations();

    return {
      runtime: {
        source: "refusal",
        attemptedModels: [],
      },
      mode: "refusal",
      title: "I can't help with voting recommendations.",
      summary: safety.notice,
      steps: [
        "Ask about election timelines, polling-day steps, or official candidate information instead.",
        "Use official voter services, ECI notices, or the candidate affidavit portal for neutral records.",
      ],
      citations,
      lastUpdated: officialElectionDataset.lastCheckedAt,
      safetyNotice: safety.notice,
      sourceConfidence: buildRefusalSourceConfidence(citations),
      usedLiveModel: false,
    };
  }

  const decision = buildDeterministicAssistantDecision(request, officialElectionDataset);

  return {
    runtime: {
      source: "template",
      attemptedModels: [],
    },
    mode: decision.mode,
    title: decision.title,
    summary: decision.summary,
    steps: decision.steps,
    citations: decision.citations,
    lastUpdated: officialElectionDataset.lastCheckedAt,
    safetyNotice: decision.safetyNotice,
    sourceConfidence: decision.sourceConfidence,
    usedLiveModel: false,
  };
}
