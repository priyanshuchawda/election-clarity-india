import { officialTimelineRecords } from "@/lib/election/timeline-record-seeds";
import type { OfficialTimelineFreshnessStatus, OfficialTimelineRecord } from "@/lib/election/types";

export { officialTimelineRecords } from "@/lib/election/timeline-record-seeds";
export type {
  OfficialTimelineFreshnessStatus,
  OfficialTimelineRecord,
  OfficialTimelineStatus,
} from "@/lib/election/types";

export interface OfficialTimelineSelection {
  electionId?: string;
  stateOrUt?: string;
  constituency?: string;
}

export type OfficialTimelineResolutionStatus = "matched" | "missing_jurisdiction" | "no_data";

export interface OfficialTimelineResolution {
  status: OfficialTimelineResolutionStatus;
  records: OfficialTimelineRecord[];
  fallbackRecords: OfficialTimelineRecord[];
  message: string;
  freshnessStatus: OfficialTimelineFreshnessStatus;
  requestedJurisdiction?: string;
}

function normalizeTimelineSearch(value: string | undefined) {
  return (value ?? "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function includesNormalized(value: string | undefined, query: string | undefined) {
  const normalizedQuery = normalizeTimelineSearch(query);

  return normalizedQuery.length === 0 || normalizeTimelineSearch(value).includes(normalizedQuery);
}

function equalsNormalized(value: string | undefined, query: string | undefined) {
  const normalizedQuery = normalizeTimelineSearch(query);

  return normalizedQuery.length === 0 || normalizeTimelineSearch(value) === normalizedQuery;
}

function sortTimelineRecords(records: OfficialTimelineRecord[]) {
  return [...records].sort((left, right) => {
    const dateOrder = left.startDate.localeCompare(right.startDate);
    if (dateOrder !== 0) return dateOrder;

    return left.phaseName.localeCompare(right.phaseName);
  });
}

function summarizeFreshness(records: OfficialTimelineRecord[]): OfficialTimelineFreshnessStatus {
  if (records.length === 0) {
    return "unavailable";
  }

  return records.some((record) => record.freshnessStatus !== "verified") ? "stale" : "verified";
}

function describeJurisdiction(selection: OfficialTimelineSelection) {
  const constituency = selection.constituency?.trim();
  const stateOrUt = selection.stateOrUt?.trim();

  if (constituency && stateOrUt) {
    return `${constituency}, ${stateOrUt}`;
  }

  return constituency || stateOrUt;
}

export function filterOfficialTimelineRecords(records: OfficialTimelineRecord[], query: string) {
  const normalizedQuery = normalizeTimelineSearch(query);

  if (!normalizedQuery) {
    return records;
  }

  return records.filter((record) =>
    [
      record.electionName,
      record.stateOrUt,
      record.constituency,
      record.phaseName,
      record.dateLabel,
      record.status,
      record.sourceLabel,
    ]
      .map(normalizeTimelineSearch)
      .some((value) => value.includes(normalizedQuery)),
  );
}

export function resolveOfficialTimelineRecords(
  selection: OfficialTimelineSelection,
  records: OfficialTimelineRecord[] = officialTimelineRecords,
): OfficialTimelineResolution {
  const electionScopedRecords = records.filter((record) =>
    equalsNormalized(record.electionId, selection.electionId),
  );
  const fallbackRecords = sortTimelineRecords(
    electionScopedRecords.filter((record) => record.electionLevel === "national"),
  );
  const requestedJurisdiction = describeJurisdiction(selection);

  if (selection.constituency && !selection.stateOrUt) {
    return {
      status: "missing_jurisdiction",
      records: [],
      fallbackRecords,
      requestedJurisdiction,
      freshnessStatus: summarizeFreshness(fallbackRecords),
      message:
        "Share the state or UT with the constituency so the tracker can avoid matching the wrong seat.",
    };
  }

  if (!selection.stateOrUt && !selection.constituency) {
    return {
      status: "matched",
      records: fallbackRecords,
      fallbackRecords,
      freshnessStatus: summarizeFreshness(fallbackRecords),
      message: "Showing the national official schedule because no local jurisdiction is selected.",
    };
  }

  const stateRecords = electionScopedRecords.filter((record) =>
    includesNormalized(record.stateOrUt, selection.stateOrUt),
  );
  const localRecords = selection.constituency
    ? stateRecords.filter((record) =>
        includesNormalized(record.constituency, selection.constituency),
      )
    : [];
  const matchedRecords = localRecords.length > 0 ? localRecords : stateRecords;

  if (matchedRecords.length === 0) {
    return {
      status: "no_data",
      records: [],
      fallbackRecords,
      requestedJurisdiction,
      freshnessStatus: "unavailable",
      message: `No verified timeline record is loaded for ${requestedJurisdiction}. Use the ECI source links below before acting on local dates.`,
    };
  }

  const sortedRecords = sortTimelineRecords(matchedRecords);

  return {
    status: "matched",
    records: sortedRecords,
    fallbackRecords,
    requestedJurisdiction,
    freshnessStatus: summarizeFreshness(sortedRecords),
    message: `Showing official timeline records for ${requestedJurisdiction}.`,
  };
}

export function getOfficialTimelineOptions(records: OfficialTimelineRecord[]) {
  const elections = Array.from(
    new Map(records.map((record) => [record.electionId, record.electionName])).entries(),
    ([id, label]) => ({ id, label }),
  );
  const states = Array.from(
    new Set(records.map((record) => record.stateOrUt).filter((value): value is string => !!value)),
  ).sort();
  const constituencies = Array.from(
    new Set(
      records.map((record) => record.constituency).filter((value): value is string => !!value),
    ),
  ).sort();

  return {
    elections,
    states,
    constituencies,
  };
}
