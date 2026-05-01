import type { FunctionDeclaration } from "@google/genai";
import { formatProviderErrorForLog } from "@shared/provider-error-redaction";

import { withAssistantRuntime, type GeminiRuntimeConfig } from "../runtime";
import type { AssistantRequest, AssistantResponse } from "../types";
import type { CostTracker } from "../cost-tracker";
import type { GeminiModelAvailabilityService } from "../gemini-model-availability";

import { canonicalizeGroundedModelResponse } from "./canonicalize";

export interface GeminiResult {
  text: string;
  groundingSources?: AssistantResponse["runtime"]["groundingSources"];
  usage?: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
  toolResults?: AssistantFunctionToolExecution[];
}

export interface AssistantFunctionToolExecution {
  toolName: string;
  success: boolean;
  data: unknown;
  error?: string;
}

export interface AssistantFunctionToolset {
  declarations: FunctionDeclaration[];
  execute: (name: string, args: Record<string, unknown>) => Promise<AssistantFunctionToolExecution>;
}

export type GeminiGenerateText = (
  model: string,
  prompt: string,
  systemInstruction?: string,
  functionToolset?: AssistantFunctionToolset,
) => Promise<GeminiResult>;

export type AssistantUsageSummary = {
  inputTokens: number;
  outputTokens: number;
  totalCostUSD: number;
};

export type GeminiGenerationAttempt = {
  attemptedModels: string[];
  failureReason?: NonNullable<AssistantResponse["runtime"]["failureReason"]>;
  finalModel: string | null;
  groundingSources?: AssistantResponse["runtime"]["groundingSources"];
  resultText: string | null;
  usage?: AssistantUsageSummary;
};

export type MaybeEnhanceOptions = {
  config?: GeminiRuntimeConfig;
  generateText?: GeminiGenerateText;
  availabilityService?: GeminiModelAvailabilityService;
  costTracker?: CostTracker;
  requestContext?: AssistantRequest;
  functionToolset?: AssistantFunctionToolset;
};

export function createTemplateRuntimeResponse(
  draftResponse: AssistantResponse,
  attemptedModels: string[],
  failureReason: NonNullable<AssistantResponse["runtime"]["failureReason"]>,
) {
  return withAssistantRuntime(draftResponse, {
    source: "template",
    attemptedModels,
    failureReason,
  });
}

function toRuntimeSource(finalModel: string, primaryModel: string): "primary" | "fallback" {
  return finalModel === primaryModel ? "primary" : "fallback";
}

function createNarratedRuntimeResponse({
  draftResponse,
  generation,
  primaryModel,
}: {
  draftResponse: AssistantResponse;
  generation: GeminiGenerationAttempt & { finalModel: string; resultText: string };
  primaryModel: string;
}) {
  const narratedResponse = canonicalizeGroundedModelResponse(generation.resultText, draftResponse);

  return withAssistantRuntime(
    {
      ...draftResponse,
      title: narratedResponse.title,
      summary: narratedResponse.summary,
      steps: narratedResponse.steps,
      citations: narratedResponse.citations,
      lastUpdated: narratedResponse.lastUpdated,
      safetyNotice: narratedResponse.safetyNotice,
    },
    {
      source: toRuntimeSource(generation.finalModel, primaryModel),
      attemptedModels: generation.attemptedModels,
      model: generation.finalModel,
      usage: generation.usage,
      groundingSources: generation.groundingSources,
    },
  );
}

export function buildNarratedOrTemplateResponse({
  draftResponse,
  generation,
  primaryModel,
}: {
  draftResponse: AssistantResponse;
  generation: GeminiGenerationAttempt & { finalModel: string; resultText: string };
  primaryModel: string;
}) {
  try {
    return createNarratedRuntimeResponse({
      draftResponse,
      generation,
      primaryModel,
    });
  } catch (error) {
    console.error(
      "[AssistantRuntime] Failed to parse model response:",
      formatProviderErrorForLog(error, {
        provider: "gemini",
        operation: "parseAssistantModelResponse",
      }),
      {
        rawOutputLength: generation.resultText.length,
      },
    );
    return createTemplateRuntimeResponse(draftResponse, generation.attemptedModels, "unknown");
  }
}
