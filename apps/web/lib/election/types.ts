export type StageStatus = "completed" | "current" | "upcoming";

export interface ElectionStage {
  slug: string;
  label: string;
  timeframe: string;
  status: StageStatus;
  details: string;
}

export interface GuideSection {
  title: string;
  summary: string;
  items: string[];
}

export interface ChecklistItem {
  title: string;
  detail: string;
}

export interface CandidateRecord {
  id: string;
  name: string;
  party: string;
  constituency: string;
  education: string;
  profession: string;
  declaredCriminalCases: number;
  declaredAssets: string;
  affidavitUrl: string;
}

export interface MockElectionDataset {
  label: string;
  disclaimer: string;
  lastUpdated: string;
  stages: ElectionStage[];
  guideSections: GuideSection[];
  pollingChecklist: ChecklistItem[];
  candidates: CandidateRecord[];
}

export interface OfficialResource {
  id: string;
  title: string;
  category: "voter_services" | "search" | "candidate" | "myth" | "eci";
  url: string;
  description: string;
  sourceLabel: string;
  lastCheckedAt: string;
  freshness: OfficialSourceFreshness;
}

export type OfficialSourceFreshnessStatus = "manual" | "verified" | "unreachable";

export interface OfficialSourceFreshness {
  lastCheckedAt: string;
  lastAttemptedAt?: string;
  status: OfficialSourceFreshnessStatus;
  statusCode?: number;
  checkedUrl?: string;
  contentChecksum?: string;
  contentLength?: number;
  provenance: string;
  error?: string | null;
}

export interface OfficialGuideSection {
  title: string;
  summary: string;
  sourceResourceIds: string[];
  items: string[];
}

export interface OfficialTimelineStage {
  slug: string;
  label: string;
  details: string;
  sourceResourceIds: string[];
}

export type OfficialTimelineStatus = "completed" | "current" | "upcoming";
export type OfficialTimelineFreshnessStatus = "verified" | "stale" | "unavailable";

export interface OfficialTimelineRecord {
  id: string;
  electionId: string;
  electionName: string;
  electionLevel: "national" | "state" | "local";
  stateOrUt?: string;
  constituency?: string;
  phaseCode:
    | "announcement"
    | "notification"
    | "nomination"
    | "scrutiny"
    | "withdrawal"
    | "polling"
    | "counting"
    | "results";
  phaseName: string;
  dateLabel: string;
  startDate: string;
  endDate?: string;
  status: OfficialTimelineStatus;
  summary: string;
  sourceLabel: string;
  sourceUrl: string;
  lastVerifiedAt: string;
  freshnessStatus: OfficialTimelineFreshnessStatus;
  freshnessReason: string;
}

export interface CandidateSourceGuide {
  title: string;
  description: string;
  sourceResourceId: string;
  availableFields: string[];
}

export interface OfficialElectionDataset {
  label: string;
  disclaimer: string;
  lastCheckedAt: string;
  resources: OfficialResource[];
  guideSections: OfficialGuideSection[];
  lifecycleStages: OfficialTimelineStage[];
  timelineRecords: OfficialTimelineRecord[];
  candidateGuides: CandidateSourceGuide[];
}
