import { GoogleGenAI, HarmBlockThreshold, HarmCategory, type SafetySetting } from "@google/genai";

import { buildAssistantPrompt } from "./prompts";
import { assistantModelResponseSchema, parseAssistantModelResponse } from "./schemas";
import {
  classifyGeminiFailure,
  createGeminiRuntimeConfig,
  shouldAttemptFallback,
  withAssistantRuntime,
  type GeminiRuntimeConfig,
} from "./runtime";
import type { AssistantResponse } from "./types";
import { createGeminiModelAvailabilityService } from "./gemini-model-availability";
import { retryGeminiCall } from "./gemini-retry";
import { globalCostTracker } from "./cost-tracker";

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
    const result = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseJsonSchema: assistantModelResponseSchema,
        safetySettings,
      },
    });

    const response = result.response;

    if (!response.text()) {
      throw new Error("Gemini returned an empty response.");
    }

    return {
      text: response.text(),
      usage: response.usageMetadata ? {
        promptTokenCount: response.usageMetadata.promptTokenCount,
        candidatesTokenCount: response.usageMetadata.candidatesTokenCount,
        totalTokenCount: response.usageMetadata.totalTokenCount,
      } : undefined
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
  
  let resultText: string | null = null;
  let finalModel: string | null = null;
  let failureReason: ReturnType<typeof classifyGeminiFailure> | undefined;

  for (let i = 0; i < modelChain.length; i++) {
    const modelToTry = globalAvailabilityService.selectFirstAvailableModel(modelChain, {
      attemptedModels: new Set(attemptedModels),
    });

    if (!modelToTry) {
      const health = modelChain.map(m => ({ model: m, health: globalAvailabilityService.getModelHealth(m) }));
      // console.log("No model available. Health state:", JSON.stringify(health));
      break;
    }

    attemptedModels.push(modelToTry);

    try {
      const result = await retryGeminiCall(
        () => generateText(modelToTry, prompt),
        {
          maxAttempts: 3,
        }
      );
      
      if (result.usage) {
        globalCostTracker.recordUsage(modelToTry, {
          inputTokens: result.usage.promptTokenCount,
          outputTokens: result.usage.candidatesTokenCount
        });
      }

      globalAvailabilityService.markModelSuccess(modelToTry);
      resultText = result.text;
      finalModel = modelToTry;
      break;
    } catch (error) {
      globalAvailabilityService.markModelFailure(modelToTry, error);
      failureReason = classifyGeminiFailure(error);

      if (!shouldAttemptFallback(failureReason)) {
        break;
      }
    }
  }

  if (resultText && finalModel) {
    return withAssistantRuntime(
      {
        ...draftResponse,
        ...parseAssistantModelResponse(JSON.parse(resultText)),
      },
      {
        source: finalModel === config.primaryModel ? "primary" : "fallback",
        attemptedModels,
        model: finalModel,
      },
    );
  }

  return withAssistantRuntime(draftResponse, {
    source: "template",
    attemptedModels,
    failureReason: failureReason ?? "capacity",
  });
}
