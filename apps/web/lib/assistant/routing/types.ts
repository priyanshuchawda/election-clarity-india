import type {
  AssistantCitation,
  AssistantMode,
  AssistantRequest,
  AssistantSourceConfidence,
} from "@/lib/ai/types";

export type DeterministicDecisionKind =
  | "timeline"
  | "eligibility_steps"
  | "procedural_flow"
  | "candidate_record"
  | "myth_check"
  | "guide"
  | "clarification";

export type RoutingSignalSource =
  | "intent"
  | "semantic_question"
  | "locale_context"
  | "jurisdiction_context"
  | "timeline_context"
  | "conversation_context"
  | "low_confidence";

export type RoutingSignal = {
  kind: DeterministicDecisionKind;
  source: RoutingSignalSource;
  score: number;
  matched?: string[];
};

export interface DeterministicAssistantDecision {
  kind: DeterministicDecisionKind;
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantCitation[];
  safetyNotice: string;
  sourceConfidence: AssistantSourceConfidence;
}

export type AssistantTimelinePhase = NonNullable<
  NonNullable<AssistantRequest["timelineContext"]>["phase"]
>;
