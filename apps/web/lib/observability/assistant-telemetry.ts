import type { AssistantResponse } from "@/lib/ai/types";
import { classifyQuestion } from "@/lib/safety/classifier";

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
  safetyLayers?: string[];
  safetyConfidence?: "low" | "medium" | "high";
}

export function buildAssistantTelemetryEvent(
  question: string,
  response: AssistantResponse,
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

  if (safety) {
    event.safetyLayers = safety.layers;
    event.safetyConfidence = safety.confidence;
  }

  return event;
}

export function logAssistantTelemetry(event: AssistantTelemetryEvent) {
  console.info(JSON.stringify(event));
}
