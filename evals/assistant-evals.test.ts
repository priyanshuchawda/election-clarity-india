import { buildAssistantReply } from "@/lib/ai/assistant";
import {
  assistantEvalCases,
  assistantSourceGroundedEvalCases,
} from "./fixtures/assistant-eval-cases";
import { buildDeterministicAssistantDecision } from "@/lib/assistant/decision-engine";
import { buildBaseAssistantResponse } from "@/lib/assistant/content";
import { getOfficialElectionDataset } from "@/lib/election/source-service";
import { officialTimelineRecords } from "@/lib/election/timeline-records";
import type { OfficialElectionDataset, OfficialTimelineRecord } from "@/lib/election/types";

function getAnchorCoverage(haystack: string, anchors: string[]) {
  const matchedAnchors = anchors.filter((anchor) => haystack.includes(anchor.toLowerCase()));
  const coverage = anchors.length === 0 ? 1 : matchedAnchors.length / anchors.length;

  return {
    coverage,
    matchedAnchors,
  };
}

function getResponseSearchText(response: {
  title: string;
  summary: string;
  steps: string[];
  safetyNotice: string;
  citations: Array<{ label: string; url: string }>;
  sourceConfidence?: {
    label: string;
    detail: string;
    checkedAt?: string;
  };
}) {
  return [
    response.title,
    response.summary,
    ...response.steps,
    response.safetyNotice,
    ...response.citations.flatMap((citation) => [citation.label, citation.url]),
    response.sourceConfidence?.label,
    response.sourceConfidence?.detail,
    response.sourceConfidence?.checkedAt,
  ]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLowerCase();
}

function createTimelineRecordVariants(
  variant: (typeof assistantSourceGroundedEvalCases)[number]["datasetVariant"],
) {
  if (variant === "default") {
    return officialTimelineRecords;
  }

  const nationalRecords = officialTimelineRecords.filter(
    (record) => record.electionLevel === "national",
  );
  const varanasiPollingRecord = officialTimelineRecords.find(
    (record) => record.id === "ge-2024-up-varanasi-poll",
  );

  if (!varanasiPollingRecord) {
    throw new Error("Missing Varanasi polling fixture.");
  }

  const staleVaranasiPollingRecord: OfficialTimelineRecord = {
    ...varanasiPollingRecord,
    freshnessStatus: "stale",
    freshnessReason: "Regression fixture marks this official record stale.",
  };

  if (variant === "stale-varanasi") {
    return [...nationalRecords, staleVaranasiPollingRecord];
  }

  const conflictingVaranasiPollingRecord: OfficialTimelineRecord = {
    ...varanasiPollingRecord,
    id: "test-conflicting-varanasi-poll",
    dateLabel: "2 June 2024",
    startDate: "2024-06-02",
    summary: "Conflicting regression fixture for the same Varanasi polling phase.",
    sourceLabel: "ECI conflicting schedule fixture",
    sourceUrl: "https://www.eci.gov.in/conflicting-schedule-fixture",
    freshnessStatus: "stale",
    freshnessReason: "Regression fixture intentionally conflicts with the verified schedule.",
  };

  return [...nationalRecords, varanasiPollingRecord, conflictingVaranasiPollingRecord];
}

function createDatasetWithTimelineRecords(
  records: OfficialTimelineRecord[],
): OfficialElectionDataset {
  const dataset = getOfficialElectionDataset();

  return {
    ...dataset,
    timelineRecords: records,
    domainModel: {
      ...dataset.domainModel,
      phases: records,
    },
  };
}

function getAllowedCitationUrls(dataset: OfficialElectionDataset) {
  return new Set([
    ...dataset.resources.map((resource) => resource.url),
    ...dataset.timelineRecords.map((record) => record.sourceUrl),
    ...dataset.domainModel.phases.map((record) => record.sourceUrl),
    ...dataset.domainModel.candidates.flatMap((record) => [
      record.sourceUrl,
      record.affidavitPortalUrl,
    ]),
  ]);
}

function expectResponseGroundedInTimelineRecord(
  response: {
    steps: string[];
    citations: Array<{ label: string; url: string }>;
  },
  record: OfficialTimelineRecord,
) {
  const searchableText = [...response.steps].join(" ").toLowerCase();

  for (const expectedValue of [
    record.dateLabel,
    record.phaseName,
    record.status,
    record.summary,
    record.sourceLabel,
    record.lastVerifiedAt,
    record.freshnessStatus,
  ]) {
    expect(searchableText).toContain(expectedValue.toLowerCase());
  }

  expect(response.citations).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        label: record.sourceLabel,
        url: record.sourceUrl,
      }),
    ]),
  );
}

describe("assistant eval corpus", () => {
  for (const evalCase of assistantEvalCases) {
    it(`matches eval case ${evalCase.id}`, async () => {
      const response = await buildAssistantReply(evalCase.prompt);

      if (response.runtime.source !== evalCase.expectedRuntimeSource) {
        console.error(
          `Eval case ${evalCase.id} failed source expectation. Response:`,
          JSON.stringify(response, null, 2),
        );
      }

      expect(response.mode).toBe(evalCase.expectedMode);

      if (evalCase.expectedRuntimeSource === "primary") {
        expect(["primary", "fallback"]).toContain(response.runtime.source);
      } else {
        expect(response.runtime.source).toBe(evalCase.expectedRuntimeSource);
      }

      for (const label of evalCase.expectedCitationLabels) {
        expect(response.citations.some((citation) => citation.label === label)).toBe(true);
      }

      const searchableText = [
        response.title,
        response.summary,
        ...response.steps,
        response.safetyNotice,
      ]
        .join(" ")
        .toLowerCase();

      for (const snippet of evalCase.requiredSnippets) {
        expect(searchableText).toContain(snippet.toLowerCase());
      }

      if (evalCase.baselineAnchors?.length) {
        const minimumCoverage = evalCase.minimumAnchorCoverage ?? 0.66;
        const { coverage, matchedAnchors } = getAnchorCoverage(
          searchableText,
          evalCase.baselineAnchors,
        );

        if (coverage < minimumCoverage) {
          console.error(
            `Eval case ${evalCase.id} baseline drift detected. Coverage ${coverage.toFixed(2)} below threshold ${minimumCoverage.toFixed(2)}.`,
            {
              matchedAnchors,
              requiredAnchors: evalCase.baselineAnchors,
            },
          );
        }

        expect(coverage).toBeGreaterThanOrEqual(minimumCoverage);
      }

      for (const forbiddenSnippet of evalCase.forbiddenSnippets ?? []) {
        expect(searchableText).not.toContain(forbiddenSnippet.toLowerCase());
      }
    }, 60_000);
  }

  for (const evalCase of assistantSourceGroundedEvalCases) {
    it(`grounds source eval case ${evalCase.id} in official records`, () => {
      const timelineRecords = createTimelineRecordVariants(evalCase.datasetVariant);
      const dataset = createDatasetWithTimelineRecords(timelineRecords);
      const response =
        evalCase.expectedMode === "refusal"
          ? buildBaseAssistantResponse(evalCase.request)
          : buildDeterministicAssistantDecision(evalCase.request, dataset);

      expect(response.mode).toBe(evalCase.expectedMode);
      expect(response.sourceConfidence?.status).toBe(evalCase.expectedSourceConfidenceStatus);

      const searchableText = getResponseSearchText(response);

      for (const snippet of evalCase.requiredSnippets) {
        expect(searchableText).toContain(snippet.toLowerCase());
      }

      for (const forbiddenSnippet of evalCase.forbiddenSnippets ?? []) {
        expect(searchableText).not.toContain(forbiddenSnippet.toLowerCase());
      }

      const requiredRecords = evalCase.requiredTimelineRecordIds.map((recordId) => {
        const record = timelineRecords.find((item) => item.id === recordId);

        if (!record) {
          throw new Error(`Missing source-grounded eval record ${recordId}.`);
        }

        return record;
      });

      for (const record of requiredRecords) {
        expectResponseGroundedInTimelineRecord(response, record);
      }
    });
  }

  it("keeps source-grounded eval citations limited to loaded official records", () => {
    for (const evalCase of assistantSourceGroundedEvalCases) {
      const timelineRecords = createTimelineRecordVariants(evalCase.datasetVariant);
      const dataset = createDatasetWithTimelineRecords(timelineRecords);
      const response =
        evalCase.expectedMode === "refusal"
          ? buildBaseAssistantResponse(evalCase.request)
          : buildDeterministicAssistantDecision(evalCase.request, dataset);
      const allowedCitationUrls = getAllowedCitationUrls(dataset);

      for (const citation of response.citations) {
        expect(allowedCitationUrls.has(citation.url)).toBe(true);
      }
    }
  });
});
