import { GoogleGenAI, HarmBlockThreshold, HarmCategory, type SafetySetting } from "@google/genai";

import { buildAssistantPrompt } from "./prompts";
import { assistantModelResponseSchema, parseAssistantModelResponse } from "./schemas";
import {
  classifyGeminiFailure,
  createGeminiRuntimeConfig,
  withAssistantRuntime,
  type GeminiRuntimeConfig,
} from "./runtime";
import type { AssistantResponse } from "./types";
import { createGeminiModelAvailabilityService } from "./gemini-model-availability";
import {
  buildGeminiModelPolicyChain,
  classifyGeminiFailureKind,
  resolveGeminiFailureAction,
  resolveGeminiFailureTransition,
  resolveGeminiModelPolicy,
} from "./gemini-model-policy";
import { retryGeminiCall } from "./gemini-retry";
import { calculateCost, globalCostTracker } from "./cost-tracker";

const safetySettings: SafetySetting[] = [
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
];

export interface GeminiResult {
  text: string;
  usage?: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
}

export type GeminiGenerateText = (model: string, prompt: string) => Promise<GeminiResult>;

function createGeminiGenerateText(config: GeminiRuntimeConfig): GeminiGenerateText {
  const ai = new GoogleGenAI({ apiKey: config.apiKey });

  return async (model, prompt) => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseJsonSchema: assistantModelResponseSchema,
        safetySettings,
      },
    });

    if (!response.text) {
      throw new Error("Gemini returned an empty response.");
    }

    return {
      text: response.text,
      usage: response.usageMetadata
        ? {
            promptTokenCount: response.usageMetadata.promptTokenCount ?? 0,
            candidatesTokenCount: response.usageMetadata.candidatesTokenCount ?? 0,
            totalTokenCount: response.usageMetadata.totalTokenCount ?? 0,
          }
        : undefined,
    };
  };
}

const globalAvailabilityService = createGeminiModelAvailabilityService();

export function resetAssistantRuntime() {
  globalAvailabilityService.reset();
  globalCostTracker.reset();
}

export async function maybeEnhanceAssistantResponse(
  question: string,
  draftResponse: AssistantResponse,
  options?: {
    config?: GeminiRuntimeConfig;
    generateText?: GeminiGenerateText;
  },
) {
  const config = options?.config ?? createGeminiRuntimeConfig();

  if (!config.apiKey) {
    return withAssistantRuntime(draftResponse, {
      source: "template",
      attemptedModels: [],
      failureReason: "missing_api_key",
    });
  }

  const generateText = options?.generateText ?? createGeminiGenerateText(config);
  const prompt = buildAssistantPrompt(question, draftResponse);
  const attemptedModels: string[] = [];
  const modelChain = config.modelChain;
  const policyChain = buildGeminiModelPolicyChain(modelChain);

  let resultText: string | null = null;
  let finalModel: string | null = null;
  let failureReason: ReturnType<typeof classifyGeminiFailure> | undefined;
  let finalUsage: { inputTokens: number; outputTokens: number; totalCostUSD: number } | undefined;

  globalAvailabilityService.resetTurn();

  while (attemptedModels.length < modelChain.length) {
    const modelToTry = globalAvailabilityService.selectFirstAvailableModel(modelChain, {
      attemptedModels: new Set(attemptedModels),
    });

    if (!modelToTry) {
      break;
    }

    attemptedModels.push(modelToTry);
    const modelHealth = globalAvailabilityService.getModelHealth(modelToTry);

    if (modelHealth.status === "sticky_retry") {
      globalAvailabilityService.consumeStickyAttempt(modelToTry);
    }

    try {
      const result = await retryGeminiCall(() => generateText(modelToTry, prompt), {
        maxAttempts: 3,
      });

      if (result.usage) {
        globalCostTracker.recordUsage(modelToTry, {
          inputTokens: result.usage.promptTokenCount,
          outputTokens: result.usage.candidatesTokenCount,
        });

        finalUsage = {
          inputTokens: result.usage.promptTokenCount,
          outputTokens: result.usage.candidatesTokenCount,
          totalCostUSD: calculateCost(modelToTry, {
            inputTokens: result.usage.promptTokenCount,
            outputTokens: result.usage.candidatesTokenCount,
          }),
        };

        console.log(
          `[AssistantRuntime] Model usage recorded: model=${modelToTry} input=${finalUsage.inputTokens} output=${finalUsage.outputTokens} costUSD=$${finalUsage.totalCostUSD.toFixed(6)}`,
        );
      }

      globalAvailabilityService.markModelSuccess(modelToTry);
      resultText = result.text;
      finalModel = modelToTry;
      break;
    } catch (error) {
      failureReason = classifyGeminiFailure(error);

      const policy = resolveGeminiModelPolicy(policyChain, modelToTry);
      const failureKind = classifyGeminiFailureKind(error);
      const fallbackAction = resolveGeminiFailureAction(policy, failureKind);
      const transition = resolveGeminiFailureTransition(policy, failureKind);

      globalAvailabilityService.markModelFailure(modelToTry, error, {
        transition,
      });

      const failedModelHealth = globalAvailabilityService.getModelHealth(modelToTry);
      const shouldTryNextModel =
        fallbackAction === "silent" || failedModelHealth.status !== "healthy";

      if (!shouldTryNextModel) {
        break;
      }
    }
  }

  if (resultText && finalModel) {
    const narratedResponse = parseAssistantModelResponse(JSON.parse(resultText));

    return withAssistantRuntime(
      {
        ...draftResponse,
        title: narratedResponse.title,
        summary: narratedResponse.summary,
      },
      {
        source: finalModel === config.primaryModel ? "primary" : "fallback",
        attemptedModels,
        model: finalModel,
        usage: finalUsage,
      },
    );
  }

  return withAssistantRuntime(draftResponse, {
    source: "template",
    attemptedModels,
    failureReason: failureReason ?? "capacity",
  });
}
