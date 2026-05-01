import type { AssistantMode, AssistantRequest } from "@/lib/ai/types";
import { getOfficialElectionDataset } from "@/lib/election/source-service";
import type { OfficialElectionDataset } from "@/lib/election/types";

import { buildCandidateDecision } from "./decisions/candidate-decision";
import { buildClarificationDecision } from "./decisions/clarification-decision";
import { buildEligibilityDecision } from "./decisions/eligibility-decision";
import { buildGuideDecision } from "./decisions/guide-decision";
import { buildMythDecision } from "./decisions/myth-decision";
import { buildProceduralDecision } from "./decisions/procedural-decision";
import { buildTimelineDecision } from "./decisions/timeline-decision";
import {
  describeAccessibilityNeeds,
  normalizePreferredLanguage,
} from "./routing/text-normalization";
import { classifyAssistantRoute } from "./routing/signals";
import type { DeterministicAssistantDecision, DeterministicDecisionKind } from "./routing/types";

export { classifyAssistantRoute } from "./routing/signals";
export type { DeterministicAssistantDecision, DeterministicDecisionKind } from "./routing/types";

function capStepsForRequest(steps: string[], request: AssistantRequest) {
  const requestedMaxSteps = request.userConstraints?.maxSteps;
  const styleMaxSteps = request.userConstraints?.responseStyle === "concise" ? 3 : undefined;
  const maxSteps =
    typeof requestedMaxSteps === "number"
      ? Math.min(requestedMaxSteps, styleMaxSteps ?? requestedMaxSteps)
      : styleMaxSteps;

  return maxSteps ? steps.slice(0, maxSteps) : steps;
}

function withRequestContext(
  decision: DeterministicAssistantDecision,
  request: AssistantRequest,
): DeterministicAssistantDecision {
  const userConstraints = request.userConstraints;

  if (!userConstraints) {
    return decision;
  }

  const preferredLanguage = normalizePreferredLanguage(userConstraints.language);
  const accessibilityNeeds = describeAccessibilityNeeds(userConstraints.accessibilityNeeds);
  const contextNotes: string[] = [];
  let steps = [...decision.steps];

  if (userConstraints.responseStyle === "concise") {
    contextNotes.push("Kept concise by request.");
  }

  if (userConstraints.responseStyle === "detailed") {
    contextNotes.push("Expanded with verification context by request.");
    steps = [
      ...steps,
      "After each step, compare the result with the cited official source before acting on it.",
    ];
  }

  if (preferredLanguage && preferredLanguage !== "English") {
    contextNotes.push(`Language preference: shape wording for ${preferredLanguage}.`);
  }

  if (accessibilityNeeds) {
    contextNotes.push(
      `Accessibility preference: use ordered, plain-language steps suitable for ${accessibilityNeeds}.`,
    );
  }

  steps = capStepsForRequest(steps, request);

  return {
    ...decision,
    summary: [decision.summary, ...contextNotes].join(" "),
    steps,
  };
}

function inferDecisionKind(request: AssistantRequest): DeterministicDecisionKind {
  return classifyAssistantRoute(request).kind;
}

export function buildDeterministicAssistantDecision(
  request: AssistantRequest,
  officialElectionDataset: OfficialElectionDataset = getOfficialElectionDataset(),
): DeterministicAssistantDecision {
  const kind = inferDecisionKind(request);
  const builders: Record<DeterministicDecisionKind, () => DeterministicAssistantDecision> = {
    timeline: () => buildTimelineDecision(officialElectionDataset, request),
    candidate_record: () => buildCandidateDecision(officialElectionDataset),
    myth_check: () => buildMythDecision(officialElectionDataset),
    eligibility_steps: () => buildEligibilityDecision(officialElectionDataset),
    procedural_flow: () => buildProceduralDecision(officialElectionDataset, request),
    guide: () => buildGuideDecision(officialElectionDataset),
    clarification: () => buildClarificationDecision(),
  };

  return withRequestContext(builders[kind](), request);
}

export function getAssistantMode(question: string): AssistantMode {
  const decision = buildDeterministicAssistantDecision({
    contractVersion: "1",
    question,
  });

  return decision.mode;
}
