export const assistantModes = [
  "guide",
  "timeline",
  "scenario",
  "candidate_record",
  "myth_check",
  "refusal",
] as const;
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

export type AssistantSourceConfidenceStatus =
  | "fresh"
  | "stale"
  | "unavailable"
  | "generic"
  | "jurisdiction_mismatch";

export interface AssistantSourceConfidence {
  status: AssistantSourceConfidenceStatus;
  label: string;
  detail: string;
  checkedAt?: string;
  citationUrls: string[];
}

export type AssistantRuntimeSource = "refusal" | "template" | "primary" | "fallback";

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
  groundingSources?: Array<"google_search_grounding">;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalCostUSD: number;
  };
}

export type AssistantGroundingStatus =
  | "not_allowed"
  | "applied"
  | "invalid_input"
  | "unavailable"
  | "not_configured";

export interface AssistantGroundedPlace {
  placeId?: string;
  displayName: string;
  formattedAddress: string;
  googleMapsUri: string;
}

export interface AssistantGroundingOfficialSource {
  recordId: string;
  label: string;
  url: string;
  destinationLabel: string;
  destinationAddress: string;
}

export interface AssistantGroundingMetadata {
  provider: "google_places";
  required: boolean;
  status: AssistantGroundingStatus;
  officialSource?: AssistantGroundingOfficialSource;
  place?: AssistantGroundedPlace;
}

export interface AssistantResponse {
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantCitation[];
  lastUpdated: string;
  safetyNotice: string;
  sourceConfidence?: AssistantSourceConfidence;
  usedLiveModel: boolean;
  runtime: AssistantRuntimeMetadata;
  grounding?: AssistantGroundingMetadata;
}

export type AssistantRequestContractVersion = "1" | "2";

export type AssistantRequestIntent =
  | "guide"
  | "timeline"
  | "scenario"
  | "candidate_record"
  | "myth_check"
  | "general";

export interface AssistantTimelineContext {
  electionLevel?: "national" | "state" | "local";
  phase?: "registration" | "campaign" | "polling" | "counting" | "results";
  stateOrUt?: string;
  constituency?: string;
}

export interface AssistantUserConstraints {
  language?: string;
  responseStyle?: "concise" | "standard" | "detailed";
  maxSteps?: number;
  accessibilityNeeds?: string[];
}

export interface AssistantConversationTurn {
  role: "user" | "assistant";
  message: string;
}

export interface AssistantRequest {
  contractVersion: AssistantRequestContractVersion;
  question: string;
  intent?: AssistantRequestIntent;
  timelineContext?: AssistantTimelineContext;
  userConstraints?: AssistantUserConstraints;
  conversationHistory?: AssistantConversationTurn[];
}
export interface AssistantModelResponse {
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantResponse["citations"];
  lastUpdated: string;
  safetyNotice: string;
}
