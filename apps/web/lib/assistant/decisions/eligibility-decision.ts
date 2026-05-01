import type { OfficialElectionDataset } from "@/lib/election/types";

import { toCitations } from "../citations";
import type { DeterministicAssistantDecision } from "../routing/types";
import { buildFreshSourceConfidence } from "../source-confidence";

export function buildEligibilityDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const eligibilitySection = officialElectionDataset.guideSections[0];
  const citations = toCitations(
    eligibilitySection?.sourceResourceIds ?? ["voters-portal", "electoral-search"],
  );

  return {
    kind: "eligibility_steps",
    mode: "guide",
    title: "Eligibility and roll-check steps",
    summary:
      "This guidance follows retrieved eligibility records so users can verify status through official voter-service workflows.",
    steps: eligibilitySection?.items ?? [
      "Use Electoral Search to confirm whether your name appears in the roll.",
      "Use the Voters' Services Portal for official service steps.",
      "Treat unofficial eligibility claims as unverified until official portals confirm them.",
    ],
    citations,
    safetyNotice: "Eligibility guidance remains procedural and does not provide political advice.",
    sourceConfidence: buildFreshSourceConfidence(citations, officialElectionDataset.lastCheckedAt),
  };
}
