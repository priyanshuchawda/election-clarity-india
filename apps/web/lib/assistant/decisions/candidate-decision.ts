import type { OfficialElectionDataset } from "@/lib/election/types";

import { toCitations } from "../citations";
import type { DeterministicAssistantDecision } from "../routing/types";
import { buildFreshSourceConfidence } from "../source-confidence";

export function buildCandidateDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const candidateGuide = officialElectionDataset.candidateGuides[0];
  const citations = toCitations([candidateGuide?.sourceResourceId ?? "candidate-affidavit"]);

  return {
    kind: "candidate_record",
    mode: "candidate_record",
    title: "How to inspect candidate records",
    summary:
      "The decision engine routes candidate questions to retrieved inspection records instead of ranking or persuasion.",
    steps: [
      "Use the official affidavit portal for declared candidate fields.",
      "Check source-side filing records before relying on third-party summaries.",
      "Treat candidate data as inspection context, not endorsement guidance.",
    ],
    citations,
    safetyNotice: "Candidate answers stay neutral and do not rank or recommend candidates.",
    sourceConfidence: buildFreshSourceConfidence(citations, officialElectionDataset.lastCheckedAt),
  };
}
