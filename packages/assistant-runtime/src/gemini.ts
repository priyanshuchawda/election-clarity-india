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

export type GeminiGenerateText = (model: string, prompt: string) => Promise<string>;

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

    return response.text;
  };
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

  try {
    attemptedModels.push(config.primaryModel);
    const primaryText = await generateText(config.primaryModel, prompt);

    return withAssistantRuntime(
      {
        ...draftResponse,
        ...parseAssistantModelResponse(JSON.parse(primaryText)),
      },
      {
        source: "primary",
        attemptedModels,
        model: config.primaryModel,
      },
    );
  } catch (error) {
    const primaryFailure = classifyGeminiFailure(error);

    if (!shouldAttemptFallback(primaryFailure)) {
      return withAssistantRuntime(draftResponse, {
        source: "template",
        attemptedModels,
        failureReason: primaryFailure,
      });
    }

    try {
      attemptedModels.push(config.fallbackModel);
      const fallbackText = await generateText(config.fallbackModel, prompt);

      return withAssistantRuntime(
        {
          ...draftResponse,
          ...parseAssistantModelResponse(JSON.parse(fallbackText)),
        },
        {
          source: "fallback",
          attemptedModels,
          model: config.fallbackModel,
        },
      );
    } catch (fallbackError) {
      return withAssistantRuntime(draftResponse, {
        source: "template",
        attemptedModels,
        failureReason: classifyGeminiFailure(fallbackError),
      });
    }
  }
}
