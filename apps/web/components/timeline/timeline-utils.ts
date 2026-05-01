import type { OfficialTimelineRecord } from "@/lib/election/timeline-records";
import { generateCalendarDeepLink } from "@/lib/google-services/calendar-deeplinks";

export type TimelineJurisdictionChoice = {
  constituency: string;
  stateOrUt: string;
};

export function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

export function normalizeChoice(value: string | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function getCalendarEventType(record: OfficialTimelineRecord) {
  if (record.phaseCode === "polling") return "polling_day";
  if (record.phaseCode === "counting") return "counting_day";
  if (record.phaseCode === "results") return "results_day";
  if (record.phaseCode === "nomination") return "nomination_filing";

  return "custom";
}

export function buildTimelineCalendarLink(record: OfficialTimelineRecord) {
  if (!record.startDate || record.freshnessStatus !== "verified") {
    return undefined;
  }

  return generateCalendarDeepLink({
    title: `${record.electionName}: ${record.phaseName}`,
    description: [
      record.summary,
      `Official source: ${record.sourceLabel}`,
      record.sourceUrl,
      `Last verified: ${record.lastVerifiedAt}`,
      `Freshness: ${record.freshnessReason}`,
      "Timezone: Asia/Kolkata. Verify current local details before acting.",
    ].join("\n"),
    startDate: record.startDate,
    endDate: record.endDate,
    location: record.constituency
      ? `${record.constituency}, ${record.stateOrUt}`
      : record.stateOrUt || "India",
    timeZone: "Asia/Kolkata",
    eventType: getCalendarEventType(record),
  });
}
