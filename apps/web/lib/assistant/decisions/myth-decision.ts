import type { OfficialElectionDataset } from "@/lib/election/types";

import { toCitations } from "../citations";
import type { DeterministicAssistantDecision } from "../routing/types";
import { buildFreshSourceConfidence } from "../source-confidence";

export function buildMythDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const citations = toCitations(["myth-vs-reality"]);

  return {
    kind: "myth_check",
    mode: "myth_check",
    title: "Process myths should be checked against official references",
    summary:
      "Questions about EVM or VVPAT should be handled as neutral clarification requests, not as rumor amplification.",
    steps: [
      "Start with official election references instead of viral claims.",
      "Separate the process question from political argument or persuasion.",
      "Look for the official explanation page before accepting a forwarded claim as true.",
    ],
    citations,
    safetyNotice:
      "Myth-check answers should clarify process with citations, not produce opinion or fear-driven content.",
    sourceConfidence: buildFreshSourceConfidence(citations, officialElectionDataset.lastCheckedAt),
  };
}
