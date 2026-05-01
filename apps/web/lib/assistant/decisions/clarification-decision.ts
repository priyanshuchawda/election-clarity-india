import { toCitations } from "../citations";
import type { DeterministicAssistantDecision } from "../routing/types";
import { buildGenericSourceConfidence } from "../source-confidence";

export function buildClarificationDecision(): DeterministicAssistantDecision {
  const citations = toCitations(["voters-portal", "eci-home"]);

  return {
    kind: "clarification",
    mode: "guide",
    title: "Tell me which election task you want help with",
    summary:
      "I need one more detail before choosing a source-backed route, so I do not guess from a low-confidence question.",
    steps: [
      "Ask about one concrete task: voter status, election timeline, candidate affidavits, EVM/VVPAT myths, or a polling-day issue.",
      "Add your state or UT and constituency when the question depends on a local election context.",
      "I will keep the answer neutral and cite the official source records used for the chosen route.",
    ],
    citations,
    safetyNotice:
      "Clarification keeps the assistant from inventing context or giving political advice.",
    sourceConfidence: buildGenericSourceConfidence(citations),
  };
}
