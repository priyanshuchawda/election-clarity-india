import { GoogleGenAI, Type, HarmCategory, HarmBlockThreshold, ThinkingLevel } from "@google/genai";

import { buildAssistantPrompt } from "./prompts";
import { parseAssistantModelResponse } from "./schemas";
import {
  classifyGeminiFailure,
  createGeminiRuntimeConfig,
  withAssistantRuntime,
  type GeminiRuntimeConfig,
} from "./runtime";
import type { AssistantResponse } from "./types";
import {
  createGeminiModelAvailabilityService,
  type GeminiModelAvailabilityService,
} from "./gemini-model-availability";
import {
  buildGeminiModelPolicyChain,
  classifyGeminiFailureKind,
  resolveGeminiFailureAction,
  resolveGeminiFailureTransition,
  resolveGeminiModelPolicy,
} from "./gemini-model-policy";
import { retryGeminiCall } from "./gemini-retry";
import { calculateCost, CostTracker } from "./cost-tracker";

const internalGeminiResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    summary: { type: Type.STRING },
  },
  required: ["title", "summary"],
};

export interface GeminiResult {
  text: string;
  usage?: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
}

export type GeminiGenerateText = (
  model: string,
  prompt: string,
  systemInstruction?: string,
) => Promise<GeminiResult>;

let sharedGenAIClient: GoogleGenAI | null = null;
let sharedGenAIConfigKey: string | null = null;

function getSharedGenAIClient(config: GeminiRuntimeConfig): GoogleGenAI {
  if (sharedGenAIClient && sharedGenAIConfigKey === config.apiKey) {
    return sharedGenAIClient;
  }
  sharedGenAIClient = new GoogleGenAI({ apiKey: config.apiKey });
  sharedGenAIConfigKey = config.apiKey;
  return sharedGenAIClient;
}

function createGeminiGenerateText(config: GeminiRuntimeConfig): GeminiGenerateText {
  const ai = getSharedGenAIClient(config);

  return async (model, prompt, sysInstruction) => {
    const isGemini3 = model.includes("gemini-3");

    // Add built-in Google Search tool for Gemini 3
    const tools = isGemini3 ? [{ googleSearch: {} }] : undefined;
    const toolConfig = isGemini3 ? { includeServerSideToolInvocations: true } : undefined;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: sysInstruction,
        temperature: isGemini3 ? 1.0 : 0.2,
        responseMimeType: "application/json",
        responseJsonSchema: internalGeminiResponseSchema,
        tools,
        toolConfig,
        safetySettings: [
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
        ],
        thinkingConfig: isGemini3 ? { thinkingLevel: ThinkingLevel.LOW } : { thinkingBudget: 1024 },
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

export async function maybeEnhanceAssistantResponse(
  question: string,
  draftResponse: AssistantResponse,
  options?: {
    config?: GeminiRuntimeConfig;
    generateText?: GeminiGenerateText;
    availabilityService?: GeminiModelAvailabilityService;
    costTracker?: CostTracker;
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

  const availabilityService =
    options?.availabilityService ?? createGeminiModelAvailabilityService();
  const costTracker = options?.costTracker ?? new CostTracker();

  let resultText: string | null = null;
  let finalModel: string | null = null;
  let failureReason: ReturnType<typeof classifyGeminiFailure> | undefined;
  let finalUsage: { inputTokens: number; outputTokens: number; totalCostUSD: number } | undefined;

  availabilityService.resetTurn();

  while (attemptedModels.length < modelChain.length) {
    const modelToTry = availabilityService.selectFirstAvailableModel(modelChain, {
      attemptedModels: new Set(attemptedModels),
    });

    if (!modelToTry) {
      break;
    }

    attemptedModels.push(modelToTry);
    const modelHealth = availabilityService.getModelHealth(modelToTry);

    if (modelHealth.status === "sticky_retry") {
      availabilityService.consumeStickyAttempt(modelToTry);
    }

    try {
      const result = await retryGeminiCall(
        () => generateText(modelToTry, prompt.prompt, prompt.systemInstruction),
        {
          maxAttempts: 3,
        },
      );

      if (result.usage) {
        costTracker.recordUsage(modelToTry, {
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

        console.info(
          `[AssistantRuntime] Model usage recorded: model=${modelToTry} input=${finalUsage.inputTokens} output=${finalUsage.outputTokens} costUSD=$${finalUsage.totalCostUSD.toFixed(6)}`,
        );
      }

      availabilityService.markModelSuccess(modelToTry);
      resultText = result.text;
      finalModel = modelToTry;
      break;
    } catch (error) {
      console.error("[AssistantRuntime] Gemini generation error:", error);
      failureReason = classifyGeminiFailure(error);

      const policy = resolveGeminiModelPolicy(policyChain, modelToTry);
      const failureKind = classifyGeminiFailureKind(error);
      const fallbackAction = resolveGeminiFailureAction(policy, failureKind);
      const transition = resolveGeminiFailureTransition(policy, failureKind);

      availabilityService.markModelFailure(modelToTry, error, {
        transition,
      });

      const failedModelHealth = availabilityService.getModelHealth(modelToTry);
      const shouldTryNextModel =
        fallbackAction === "silent" || failedModelHealth.status !== "healthy";

      if (!shouldTryNextModel) {
        break;
      }
    }
  }

  if (resultText && finalModel) {
    let narratedResponse;
    try {
      const rawOutput = JSON.parse(resultText);
      const mergedResponse = {
        mode: draftResponse.mode,
        title: rawOutput.title,
        summary: rawOutput.summary,
        steps: draftResponse.steps,
        citations: draftResponse.citations,
        lastUpdated: draftResponse.lastUpdated,
        safetyNotice: draftResponse.safetyNotice,
      };
      narratedResponse = parseAssistantModelResponse(mergedResponse);
    } catch (err) {
      console.error(
        "[AssistantRuntime] Failed to parse model response:",
        err,
        "Raw Output:",
        resultText,
      );
      return withAssistantRuntime(draftResponse, {
        source: "template",
        attemptedModels,
        failureReason: "unknown",
      });
    }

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
