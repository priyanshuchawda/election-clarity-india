import type { AssistantResponse } from "@/lib/ai/types";
import { classifyQuestion } from "@/lib/safety/classifier";

export interface AssistantTelemetryEvent {
  type: "assistant_request";
  requestId?: string;
  mode: AssistantResponse["mode"];
  runtimeSource: AssistantResponse["runtime"]["source"];
  runtimeModel?: string;
  failureReason?: AssistantResponse["runtime"]["failureReason"];
  attemptedModels: string[];
  questionLength: number;
  isRefusal: boolean;
  inputTokens?: number;
  outputTokens?: number;
  totalCostUSD?: number;
  safetyLayers?: string[];
  safetyConfidence?: "low" | "medium" | "high";
  groundingProvider?: NonNullable<AssistantResponse["grounding"]>["provider"];
  groundingStatus?: NonNullable<AssistantResponse["grounding"]>["status"];
  groundingRequired?: boolean;
  groundingOfficialRecordId?: string;
  groundingHasPlace?: boolean;
}

export function buildAssistantTelemetryEvent(
  question: string,
  response: AssistantResponse,
  options?: {
    requestId?: string;
  },
): AssistantTelemetryEvent {
  const safety = response.mode === "refusal" ? classifyQuestion(question) : null;

  const event: AssistantTelemetryEvent = {
    type: "assistant_request",
    mode: response.mode,
    runtimeSource: response.runtime.source,
    runtimeModel: response.runtime.model,
    failureReason: response.runtime.failureReason,
    attemptedModels: response.runtime.attemptedModels,
    questionLength: question.length,
    isRefusal: response.mode === "refusal",
    inputTokens: response.runtime.usage?.inputTokens,
    outputTokens: response.runtime.usage?.outputTokens,
    totalCostUSD: response.runtime.usage?.totalCostUSD,
  };

  if (options?.requestId) {
    event.requestId = options.requestId;
  }

  if (safety) {
    event.safetyLayers = safety.layers;
    event.safetyConfidence = safety.confidence;
  }

  if (response.grounding) {
    event.groundingProvider = response.grounding.provider;
    event.groundingStatus = response.grounding.status;
    event.groundingRequired = response.grounding.required;
    event.groundingOfficialRecordId = response.grounding.officialSource?.recordId;
    event.groundingHasPlace = Boolean(response.grounding.place);
  }

  return event;
}

export function logAssistantTelemetry(event: AssistantTelemetryEvent) {
  console.info(JSON.stringify(event));
}
