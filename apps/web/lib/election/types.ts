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
  category:
    | "voter_services"
    | "search"
    | "candidate"
    | "myth"
    | "eci"
    | "results"
    | "complaints"
    | "state_ceo"
    | "state_election_commission";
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

export type OfficialCandidateFreshnessStatus = "verified" | "stale";

export interface OfficialCandidateField {
  label: string;
  value: string;
}

export interface OfficialCandidateRecord {
  id: string;
  name: string;
  party: string;
  stateOrUt: string;
  constituency: string;
  election: string;
  resultStatus: string;
  sourceLabel: string;
  sourceUrl: string;
  affidavitPortalUrl: string;
  lastVerifiedAt: string;
  freshnessStatus: OfficialCandidateFreshnessStatus;
  fields: OfficialCandidateField[];
}

export type CivicEntityFreshnessStatus =
  | OfficialSourceFreshnessStatus
  | OfficialTimelineFreshnessStatus
  | OfficialCandidateFreshnessStatus;

export interface CivicCitation {
  id: string;
  label: string;
  url: string;
  sourceType: "official_registry" | "official_notice" | "result_record" | "candidate_affidavit";
}

export interface CivicFreshnessState {
  ownerType: "source" | "phase" | "candidate";
  ownerId: string;
  status: CivicEntityFreshnessStatus;
  lastVerifiedAt: string;
  provenance: string;
  reason?: string;
}

export interface CivicJurisdiction {
  id: string;
  name: string;
  kind: "country" | "state_or_ut" | "constituency";
  parentId?: string;
}

export interface CivicConstituency {
  id: string;
  name: string;
  stateOrUt: string;
  jurisdictionId: string;
  electionIds: string[];
}

export interface CivicElection {
  id: string;
  name: string;
  level: "national" | "state" | "local";
  jurisdictionIds: string[];
  phaseIds: string[];
  candidateIds: string[];
  citationIds: string[];
}

export interface CivicElectionDeadline {
  id: string;
  electionId: string;
  jurisdictionId?: string;
  phaseId: string;
  label: string;
  date: string;
  status: OfficialTimelineStatus;
  citationIds: string[];
}

export interface CivicOfficialNotice {
  id: string;
  electionId: string;
  label: string;
  url: string;
  noticeType: "schedule" | "result" | "service" | "candidate";
  citationIds: string[];
  freshnessIds: string[];
}

export interface CivicPollingWorkflow {
  id: string;
  electionId: string;
  jurisdictionId?: string;
  title: string;
  steps: string[];
  sourceIds: string[];
  citationIds: string[];
}

export interface CivicElectionDomainModel {
  schemaVersion: "civic-election-domain/v1";
  generatedAt: string;
  elections: CivicElection[];
  jurisdictions: CivicJurisdiction[];
  constituencies: CivicConstituency[];
  phases: OfficialTimelineRecord[];
  deadlines: CivicElectionDeadline[];
  candidates: OfficialCandidateRecord[];
  sources: OfficialResource[];
  citations: CivicCitation[];
  freshness: CivicFreshnessState[];
  officialNotices: CivicOfficialNotice[];
  pollingWorkflows: CivicPollingWorkflow[];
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
  domainModel: CivicElectionDomainModel;
  candidateGuides: CandidateSourceGuide[];
}
