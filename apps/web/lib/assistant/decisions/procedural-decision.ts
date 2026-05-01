import type { AssistantRequest } from "@/lib/ai/types";
import type { OfficialElectionDataset } from "@/lib/election/types";

import { toCitations } from "../citations";
import { collectTermMatches } from "../routing/fuzzy-match";
import { localPollingLookupTerms } from "../routing/lexicon";
import type { DeterministicAssistantDecision } from "../routing/types";
import { buildFreshSourceConfidence, buildSourceConfidence } from "../source-confidence";

function needsLocalPollingContext(request: AssistantRequest) {
  if (collectTermMatches(request.question, localPollingLookupTerms).length === 0) {
    return false;
  }

  return !request.timelineContext?.stateOrUt || !request.timelineContext?.constituency;
}

export function buildProceduralDecision(
  officialElectionDataset: OfficialElectionDataset,
  request: AssistantRequest,
): DeterministicAssistantDecision {
  const proceduralSection = officialElectionDataset.guideSections[1];
  const needsPollingContext = needsLocalPollingContext(request);
  const citations = toCitations(
    proceduralSection?.sourceResourceIds ?? ["voters-portal", "eci-home"],
  );
  const contextClarificationStep = needsPollingContext
    ? [
        "First, tell me your state or UT and constituency so I can keep any polling-location guidance tied to the right official jurisdiction instead of guessing.",
      ]
    : [];

  return {
    kind: "procedural_flow",
    mode: "scenario",
    title: needsPollingContext
      ? "Share your jurisdiction before a polling-location lookup"
      : "A step-by-step answer for a common voter scenario",
    summary: needsPollingContext
      ? "This local polling question needs state or UT and constituency context before the assistant can safely point to location guidance."
      : "This response follows retrieved polling-day and escalation records so users can act safely when process confusion occurs.",
    steps: [
      ...contextClarificationStep,
      "Pause and verify the exact issue rather than guessing from memory or hearsay.",
      ...(proceduralSection?.items ?? [
        "Review polling information through official ECI services before travelling.",
        "Carry accepted identification and follow official booth procedures.",
        "If unresolved, ask polling staff or official support channels for escalation.",
      ]),
    ],
    citations,
    safetyNotice:
      "Scenario guidance is process-focused and should not be treated as political recommendation.",
    sourceConfidence: needsPollingContext
      ? buildSourceConfidence({
          status: "jurisdiction_mismatch",
          label: "Jurisdiction needed",
          detail:
            "Polling-location guidance needs state or UT and constituency before source confidence can be local.",
          checkedAt: officialElectionDataset.lastCheckedAt,
          citations,
        })
      : buildFreshSourceConfidence(citations, officialElectionDataset.lastCheckedAt),
  };
}
