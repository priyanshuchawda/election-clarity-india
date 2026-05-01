import type { AssistantCitation, AssistantSourceConfidence } from "@/lib/ai/types";
import type { OfficialTimelineResolution } from "@/lib/election/timeline-records";
import type { OfficialTimelineRecord } from "@/lib/election/types";

export function buildSourceConfidence(args: {
  status: AssistantSourceConfidence["status"];
  label: string;
  detail: string;
  checkedAt?: string;
  citations: AssistantCitation[];
}): AssistantSourceConfidence {
  return {
    status: args.status,
    label: args.label,
    detail: args.detail,
    checkedAt: args.checkedAt,
    citationUrls: args.citations.map((citation) => citation.url),
  };
}

export function buildGenericSourceConfidence(
  citations: AssistantCitation[],
): AssistantSourceConfidence {
  return buildSourceConfidence({
    status: "generic",
    label: "Generic official guidance",
    detail:
      "This answer uses official source records but is not tied to a specific state, constituency, or live local notice.",
    citations,
  });
}

export function buildFreshSourceConfidence(
  citations: AssistantCitation[],
  checkedAt: string,
): AssistantSourceConfidence {
  return buildSourceConfidence({
    status: "fresh",
    label: "Fresh official source match",
    detail: "The answer is tied to verified official records for the selected workflow.",
    checkedAt,
    citations,
  });
}

export function buildTimelineSourceConfidence(
  resolution: OfficialTimelineResolution,
  citations: AssistantCitation[],
): AssistantSourceConfidence {
  const checkedAt =
    resolution.records[0]?.lastVerifiedAt ?? resolution.fallbackRecords[0]?.lastVerifiedAt;

  if (resolution.status === "missing_jurisdiction") {
    return buildSourceConfidence({
      status: "jurisdiction_mismatch",
      label: "Jurisdiction needed",
      detail:
        "The request names local election context without enough jurisdiction detail to safely match an official record.",
      checkedAt,
      citations,
    });
  }

  if (resolution.status === "no_data") {
    return buildSourceConfidence({
      status: "unavailable",
      label: "No official local record loaded",
      detail: resolution.message,
      checkedAt,
      citations,
    });
  }

  if (resolution.freshnessStatus === "stale") {
    return buildSourceConfidence({
      status: "stale",
      label: "Stale source risk",
      detail:
        "At least one matched official record is stale or unverified, so confirm the source before acting.",
      checkedAt,
      citations,
    });
  }

  if (!resolution.requestedJurisdiction) {
    return buildGenericSourceConfidence(citations);
  }

  return buildFreshSourceConfidence(citations, checkedAt ?? "");
}

function getTimelineConflictKey(record: OfficialTimelineRecord) {
  return [
    record.electionId,
    record.stateOrUt ?? "national",
    record.constituency ?? "all",
    record.phaseCode,
  ].join("|");
}

export function getTimelineRecordConflictWarnings(records: OfficialTimelineRecord[]) {
  const recordsByPhase = new Map<string, OfficialTimelineRecord[]>();

  for (const record of records) {
    const key = getTimelineConflictKey(record);
    recordsByPhase.set(key, [...(recordsByPhase.get(key) ?? []), record]);
  }

  return Array.from(recordsByPhase.values()).flatMap((phaseRecords) => {
    if (phaseRecords.length < 2) {
      return [];
    }

    const uniqueDates = new Set(phaseRecords.map((record) => record.startDate));
    const uniqueStatuses = new Set(phaseRecords.map((record) => record.status));

    if (uniqueDates.size <= 1 && uniqueStatuses.size <= 1) {
      return [];
    }

    const jurisdiction =
      phaseRecords[0]?.constituency ?? phaseRecords[0]?.stateOrUt ?? "the national schedule";
    const phaseName = phaseRecords[0]?.phaseName ?? phaseRecords[0]?.phaseCode ?? "timeline phase";
    const sourceList = phaseRecords
      .map((record) => `${record.dateLabel} from ${record.sourceLabel}`)
      .join("; ");

    return [
      `Conflicting official timeline records are loaded for ${jurisdiction} ${phaseName}: ${sourceList}. Verify the cited ECI source before acting on this date.`,
    ];
  });
}

export function buildConflictingTimelineSourceConfidence(
  resolution: OfficialTimelineResolution,
  citations: AssistantCitation[],
) {
  return buildSourceConfidence({
    status: "stale",
    label: "Conflicting official timeline records",
    detail:
      "Matched official records disagree for the same timeline phase, so confirm the cited source before acting.",
    checkedAt: resolution.records[0]?.lastVerifiedAt,
    citations,
  });
}
