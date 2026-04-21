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

export type AssistantRuntimeSource =
  | "refusal"
  | "template"
  | "primary"
  | "fallback";

export type AssistantRuntimeFailureReason =
  | "missing_api_key"
  | "capacity"
  | "quota"
  | "retryable"
  | "invalid_config"
  | "terminal"
  | "unknown";

export interface AssistantRuntimeMetadata {
  source: AssistantRuntimeSource;
  attemptedModels: string[];
  model?: string;
  failureReason?: AssistantRuntimeFailureReason;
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
  runtime: AssistantRuntimeMetadata;
}

export interface AssistantRequest {
  question: string;
}
