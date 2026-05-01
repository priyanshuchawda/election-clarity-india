import { electionTypeEducationRecords } from "@/lib/election/election-type-education";
import type { OfficialElectionDataset } from "@/lib/election/types";

import { toCitations } from "../citations";
import type { DeterministicAssistantDecision } from "../routing/types";
import { buildGenericSourceConfidence } from "../source-confidence";

export function buildGuideDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const citations = [
    ...toCitations(["voters-portal", "eci-home"]),
    ...Array.from(
      new Map(
        electionTypeEducationRecords
          .flatMap((record) => record.citations)
          .map((citation) => [citation.url, { label: citation.label, url: citation.url }]),
      ).values(),
    ),
  ];
  const electionTypeSteps = electionTypeEducationRecords.map(
    (record) => `${record.name}: ${record.plainLanguageRole} Boundary: ${record.dataBoundary}`,
  );

  return {
    kind: "guide",
    mode: "guide",
    title: "Begin with the election guide",
    summary:
      "Guide responses use retrieved section summaries, election-type education, and direct users toward official verification paths.",
    steps: [
      ...officialElectionDataset.guideSections.map(
        (section) => `${section.title}: ${section.summary}`,
      ),
      ...electionTypeSteps,
    ],
    citations,
    safetyNotice: "Guide answers are educational and should never be treated as political advice.",
    sourceConfidence: buildGenericSourceConfidence(citations),
  };
}
