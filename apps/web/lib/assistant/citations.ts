import type { AssistantCitation } from "@/lib/ai/types";
import { getOfficialResourceById } from "@/lib/election/source-service";
import type { OfficialTimelineResolution } from "@/lib/election/timeline-records";

export function toCitations(resourceIds: string[]): AssistantCitation[] {
  return resourceIds
    .map((resourceId) => getOfficialResourceById(resourceId))
    .filter((resource) => resource !== undefined)
    .map((resource) => ({
      label: resource.title,
      url: resource.url,
    }));
}

export function uniqueCitations(citations: AssistantCitation[]) {
  return Array.from(
    new Map(citations.map((citation) => [citation.url.trim().toLowerCase(), citation])).values(),
  );
}

export function timelineRecordsToCitations(
  resolution: OfficialTimelineResolution,
): AssistantCitation[] {
  const recordCitations = [...resolution.records, ...resolution.fallbackRecords].map((record) => ({
    label: record.sourceLabel,
    url: record.sourceUrl,
  }));

  return uniqueCitations(recordCitations.length > 0 ? recordCitations : toCitations(["eci-home"]));
}
