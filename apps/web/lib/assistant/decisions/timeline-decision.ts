import type { AssistantRequest } from "@/lib/ai/types";
import { resolveOfficialTimelineRecords } from "@/lib/election/timeline-records";
import type { OfficialElectionDataset } from "@/lib/election/types";

import { timelineRecordsToCitations } from "../citations";
import { localTimelineLookupTerms } from "../routing/lexicon";
import { collectTermMatches } from "../routing/fuzzy-match";
import type { DeterministicAssistantDecision } from "../routing/types";
import {
  buildConflictingTimelineSourceConfidence,
  buildSourceConfidence,
  buildTimelineSourceConfidence,
  getTimelineRecordConflictWarnings,
} from "../source-confidence";

function needsTimelineJurisdictionContext(request: AssistantRequest) {
  if (collectTermMatches(request.question, localTimelineLookupTerms).length === 0) {
    return false;
  }

  return !request.timelineContext?.stateOrUt && !request.timelineContext?.constituency;
}

function buildTimelineRecordStep(
  record: ReturnType<typeof resolveOfficialTimelineRecords>["records"][number],
) {
  return `${record.dateLabel} — ${record.phaseName} (${record.status}): ${record.summary} Source: ${record.sourceLabel}; last verified ${record.lastVerifiedAt}; freshness ${record.freshnessStatus}.`;
}

export function buildTimelineDecision(
  officialElectionDataset: OfficialElectionDataset,
  request: AssistantRequest,
): DeterministicAssistantDecision {
  if (needsTimelineJurisdictionContext(request)) {
    const nationalResolution = resolveOfficialTimelineRecords(
      { electionId: "lok-sabha-2024" },
      officialElectionDataset.domainModel.phases,
    );
    const citations = timelineRecordsToCitations(nationalResolution);

    return {
      kind: "timeline",
      mode: "timeline",
      title: "Share your state or constituency for local timeline dates",
      summary:
        "Local timeline questions need jurisdiction before the assistant can safely identify polling or result dates.",
      steps: [
        "Tell me the state or UT, and add the constituency when the question depends on a specific seat.",
        "Until then, use the national schedule below only as a broad reference, not as your local polling date.",
        ...nationalResolution.records.slice(0, 3).map(buildTimelineRecordStep),
      ],
      citations,
      safetyNotice:
        "Timeline guidance must stay tied to the official jurisdiction record instead of guessing local dates.",
      sourceConfidence: buildSourceConfidence({
        status: "jurisdiction_mismatch",
        label: "Jurisdiction needed",
        detail: "This local timeline answer is generic until a state or constituency is supplied.",
        checkedAt: nationalResolution.records[0]?.lastVerifiedAt,
        citations,
      }),
    };
  }

  const resolution = resolveOfficialTimelineRecords(
    {
      electionId: "lok-sabha-2024",
      stateOrUt: request.timelineContext?.stateOrUt,
      constituency: request.timelineContext?.constituency,
    },
    officialElectionDataset.domainModel.phases,
  );
  const citations = timelineRecordsToCitations(resolution);

  if (resolution.status === "missing_jurisdiction") {
    return {
      kind: "timeline",
      mode: "timeline",
      title: "Add state or UT for constituency timeline lookup",
      summary: resolution.message,
      steps: [
        "Share both state or UT and constituency before relying on a seat-level timeline.",
        ...resolution.fallbackRecords.slice(0, 3).map(buildTimelineRecordStep),
      ],
      citations,
      safetyNotice:
        "Timeline guidance must stay tied to the official jurisdiction record instead of guessing local dates.",
      sourceConfidence: buildTimelineSourceConfidence(resolution, citations),
    };
  }

  if (resolution.status === "no_data") {
    return {
      kind: "timeline",
      mode: "timeline",
      title: "No loaded official timeline for that jurisdiction",
      summary: resolution.message,
      steps: [
        "Use the cited ECI schedule source before acting on local dates.",
        "Try a nearby official jurisdiction label only if it matches the state or constituency name exactly.",
        ...resolution.fallbackRecords.slice(0, 3).map(buildTimelineRecordStep),
      ],
      citations,
      safetyNotice:
        "No-data timeline states should degrade visibly instead of inventing local election dates.",
      sourceConfidence: buildTimelineSourceConfidence(resolution, citations),
    };
  }

  const conflictWarnings = getTimelineRecordConflictWarnings(resolution.records);
  const hasConflictingTimelineRecords = conflictWarnings.length > 0;

  return {
    kind: "timeline",
    mode: "timeline",
    title: resolution.requestedJurisdiction
      ? `Official timeline for ${resolution.requestedJurisdiction}`
      : "Official national election timeline",
    summary: `${resolution.message} Freshness: ${
      hasConflictingTimelineRecords ? "conflicting source records" : resolution.freshnessStatus
    }.`,
    steps: [...conflictWarnings, ...resolution.records.map(buildTimelineRecordStep)],
    citations,
    safetyNotice: hasConflictingTimelineRecords
      ? "Conflicting timeline records should be treated as a verification warning, not a final local date."
      : "Timeline answers are grounded in retrieved official schedule and result records.",
    sourceConfidence: hasConflictingTimelineRecords
      ? buildConflictingTimelineSourceConfidence(resolution, citations)
      : buildTimelineSourceConfidence(resolution, citations),
  };
}
