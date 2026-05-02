import {
  FunctionCallingConfigMode,
  HarmBlockThreshold,
  HarmCategory,
  ThinkingLevel,
  type FunctionDeclaration,
} from "@google/genai";

import type { AssistantFunctionToolset } from "./runtime-response";
import { internalGeminiResponseSchema } from "./response-schema";

export const GEMINI_RETRY_ATTEMPTS = 3;
export const GEMINI_THINKING_BUDGET = 1024;

export function isGeminiThreeModel(model: string) {
  return model.includes("gemini-3");
}

export function getDeclaredFunctionNames(functionDeclarations: FunctionDeclaration[]) {
  return functionDeclarations
    .map((tool) => tool.name)
    .filter((name): name is string => typeof name === "string" && name.trim().length > 0);
}

export function buildGeminiGenerateContentConfig(
  systemInstruction: string | undefined,
  model: string,
  functionToolset?: AssistantFunctionToolset,
  options?: {
    googleSearchGroundingEnabled?: boolean;
    structuredOutput?: boolean;
  },
) {
  const isGemini3 = isGeminiThreeModel(model);
  const googleSearchGroundingEnabled = isGemini3 && options?.googleSearchGroundingEnabled === true;
  const structuredOutput = options?.structuredOutput ?? true;
  const functionDeclarations = functionToolset?.declarations ?? [];
  const functionNames = getDeclaredFunctionNames(functionDeclarations);
  const tools = [
    ...(googleSearchGroundingEnabled ? [{ googleSearch: {} }] : []),
    ...(functionNames.length > 0 ? [{ functionDeclarations }] : []),
  ];

  return {
    systemInstruction,
    temperature: isGemini3 ? 1.0 : 0.2,
    responseMimeType: structuredOutput ? "application/json" : undefined,
    responseJsonSchema: structuredOutput ? internalGeminiResponseSchema : undefined,
    tools: tools.length > 0 ? tools : undefined,
    toolConfig:
      googleSearchGroundingEnabled || functionNames.length > 0
        ? {
            ...(googleSearchGroundingEnabled ? { includeServerSideToolInvocations: true } : {}),
            ...(functionNames.length > 0
              ? {
                  functionCallingConfig: {
                    mode: FunctionCallingConfigMode.AUTO,
                  },
                }
              : {}),
          }
        : undefined,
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
    thinkingConfig: isGemini3
      ? { thinkingLevel: ThinkingLevel.LOW }
      : { thinkingBudget: GEMINI_THINKING_BUDGET },
  };
}
