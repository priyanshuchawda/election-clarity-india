import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  type SafetySetting,
} from "@google/genai";

import { buildAssistantPrompt } from "@/lib/ai/prompts";
import {
  assistantResponseSchema,
  parseAssistantResponse,
} from "@/lib/ai/schemas";
import type { AssistantResponse } from "@/lib/ai/types";

const DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview";
const FALLBACK_GEMINI_MODEL = "gemini-2.5-flash";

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

export function getGeminiRuntimeConfig() {
  return {
    apiKey: process.env.GEMINI_API_KEY?.trim() ?? "",
    model: DEFAULT_GEMINI_MODEL,
    fallbackModel: FALLBACK_GEMINI_MODEL,
  };
}

export function isGeminiConfigured() {
  return getGeminiRuntimeConfig().apiKey.length > 0;
}

export async function maybeEnhanceAssistantResponse(
  question: string,
  draftResponse: AssistantResponse,
) {
  const config = getGeminiRuntimeConfig();

  if (!config.apiKey) {
    return draftResponse;
  }

  const ai = new GoogleGenAI({ apiKey: config.apiKey });

  async function generate(model: string) {
    return ai.models.generateContent({
      model,
      contents: buildAssistantPrompt(question, draftResponse),
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseJsonSchema: assistantResponseSchema,
        safetySettings,
      },
    });
  }

  let response;

  try {
    response = await generate(config.model);
  } catch (error) {
    if (config.model === config.fallbackModel) {
      throw error;
    }

    response = await generate(config.fallbackModel);
  }

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  return parseAssistantResponse({
    ...JSON.parse(response.text),
    usedLiveModel: true,
  });
}
