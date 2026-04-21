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

