import type { AssistantResponse } from "@/lib/ai/types";

export interface AssistantTelemetryEvent {
  type: "assistant_request";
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
}

export function buildAssistantTelemetryEvent(
  question: string,
  response: AssistantResponse,
): AssistantTelemetryEvent {
  return {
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
}

export function logAssistantTelemetry(event: AssistantTelemetryEvent) {
  console.info(JSON.stringify(event));
}
