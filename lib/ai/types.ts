export type AssistantMode =
  | "guide"
  | "timeline"
  | "scenario"
  | "candidate_record"
  | "myth_check"
  | "refusal";

export interface AssistantCitation {
  label: string;
  url: string;
}

export interface AssistantResponse {
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantCitation[];
  lastUpdated: string;
  safetyNotice: string;
  usedLiveModel: boolean;
}

export interface AssistantRequest {
  question: string;
}

