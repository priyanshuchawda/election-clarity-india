import { resolveOfficialTimelineRecords } from "@/lib/election/timeline-records";

import {
  isAllowedToolValue,
  isOptionalToolString,
  timelineElectionTypes,
} from "../tool-argument-schemas";
import {
  publicInvalidArguments,
  sanitizeToolData,
  type FunctionCallResult,
} from "../tool-sanitizer";

export async function executeTimelineTool(
  args: Record<string, unknown>,
): Promise<FunctionCallResult> {
  if (
    (args.electionType !== undefined &&
      !isAllowedToolValue(args.electionType, timelineElectionTypes)) ||
    !isOptionalToolString(args.state, 64) ||
    !isOptionalToolString(args.constituency, 64)
  ) {
    return publicInvalidArguments("get_election_timeline");
  }

  const electionType = (args.electionType ?? "general") as (typeof timelineElectionTypes)[number];
  const electionId =
    electionType === "lok_sabha" || electionType === "general" ? "lok-sabha-2024" : undefined;
  const resolution = resolveOfficialTimelineRecords({
    electionId,
    stateOrUt: args.state,
    constituency: args.constituency,
  });
  const selectedRecords =
    resolution.records.length > 0 ? resolution.records : resolution.fallbackRecords;

  return {
    toolName: "get_election_timeline",
    success: true,
    data: sanitizeToolData({
      electionType,
      electionId: electionId ?? null,
      status: resolution.status,
      jurisdiction: resolution.requestedJurisdiction ?? "National",
      message: resolution.message,
      freshnessStatus: resolution.freshnessStatus,
      records: selectedRecords.map((record) => ({
        id: record.id,
        electionName: record.electionName,
        jurisdiction:
          [record.constituency, record.stateOrUt].filter(Boolean).join(", ") ||
          record.electionLevel,
        phase: record.phaseName,
        phaseCode: record.phaseCode,
        dateLabel: record.dateLabel,
        startDate: record.startDate,
        endDate: record.endDate,
        status: record.status,
        summary: record.summary,
        source: {
          label: record.sourceLabel,
          url: record.sourceUrl,
          lastVerifiedAt: record.lastVerifiedAt,
          freshnessStatus: record.freshnessStatus,
          freshnessReason: record.freshnessReason,
        },
      })),
      limitation:
        resolution.status === "matched"
          ? "These are loaded official records, not a live all-India election schedule."
          : "No matching local official timeline is loaded; use the cited national fallback records and official source links before acting on local dates.",
    }),
  };
}
