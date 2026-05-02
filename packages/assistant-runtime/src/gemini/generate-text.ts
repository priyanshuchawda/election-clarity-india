import type { Content, GenerateContentResponse, GoogleGenAI } from "@google/genai";

import type { GeminiRuntimeConfig } from "../runtime";
import { buildGeminiGenerateContentConfig } from "./config";
import { getSharedGenAIClient } from "./client";
import { executeAssistantFunctionCalls } from "./function-calls";
import type { GeminiGenerateText, GeminiResult } from "./runtime-response";

function toGeminiResultUsage(response: GenerateContentResponse): GeminiResult["usage"] {
  return response.usageMetadata
    ? {
        promptTokenCount: response.usageMetadata.promptTokenCount ?? 0,
        candidatesTokenCount: response.usageMetadata.candidatesTokenCount ?? 0,
        totalTokenCount: response.usageMetadata.totalTokenCount ?? 0,
      }
    : undefined;
}

function hasGoogleSearchGrounding(response: GenerateContentResponse) {
  const candidates = response.candidates ?? [];

  return candidates.some((candidate) => {
    const candidateRecord = candidate as Record<string, unknown>;
    return (
      candidateRecord.groundingMetadata !== undefined ||
      candidateRecord.groundingAttributions !== undefined ||
      candidateRecord.groundingChunks !== undefined
    );
  });
}

function mergeGroundingSources(
  first: GeminiResult["groundingSources"],
  second: GeminiResult["groundingSources"],
): GeminiResult["groundingSources"] {
  const sources = new Set([...(first ?? []), ...(second ?? [])]);

  return sources.size > 0 ? Array.from(sources) : undefined;
}

function getGoogleSearchGroundingSources(
  response: GenerateContentResponse,
): GeminiResult["groundingSources"] {
  return hasGoogleSearchGrounding(response) ? ["google_search_grounding"] : undefined;
}

function mergeUsageMetadata(
  first: GeminiResult["usage"],
  second: GeminiResult["usage"],
): GeminiResult["usage"] {
  if (!first && !second) {
    return undefined;
  }

  return {
    promptTokenCount: (first?.promptTokenCount ?? 0) + (second?.promptTokenCount ?? 0),
    candidatesTokenCount: (first?.candidatesTokenCount ?? 0) + (second?.candidatesTokenCount ?? 0),
    totalTokenCount: (first?.totalTokenCount ?? 0) + (second?.totalTokenCount ?? 0),
  };
}

export function createGeminiGenerateText(
  config: GeminiRuntimeConfig,
  ai: Pick<GoogleGenAI, "models"> = getSharedGenAIClient(config),
): GeminiGenerateText {
  return async (model, prompt, sysInstruction, functionToolset) => {
    const shouldSelectFunctionCalls = Boolean(functionToolset?.declarations.length);
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: buildGeminiGenerateContentConfig(sysInstruction, model, functionToolset, {
        googleSearchGroundingEnabled: config.googleSearchGroundingEnabled,
        structuredOutput: !shouldSelectFunctionCalls,
      }),
    });

    const { parts: functionResponseParts, results: toolResults } =
      await executeAssistantFunctionCalls(response.functionCalls, functionToolset);

    if (functionResponseParts.length > 0) {
      const followUpContents: Content[] = [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
        {
          role: "model",
          parts: response.functionCalls?.map((functionCall) => ({ functionCall })) ?? [],
        },
        {
          role: "user",
          parts: functionResponseParts,
        },
      ];
      const finalResponse = await ai.models.generateContent({
        model,
        contents: followUpContents,
        config: buildGeminiGenerateContentConfig(sysInstruction, model, undefined, {
          googleSearchGroundingEnabled: config.googleSearchGroundingEnabled,
        }),
      });

      if (!finalResponse.text) {
        throw new Error("Gemini returned an empty response after function execution.");
      }

      return {
        text: finalResponse.text,
        groundingSources: mergeGroundingSources(
          getGoogleSearchGroundingSources(response),
          getGoogleSearchGroundingSources(finalResponse),
        ),
        usage: mergeUsageMetadata(
          toGeminiResultUsage(response),
          toGeminiResultUsage(finalResponse),
        ),
        toolResults,
      };
    }

    if (shouldSelectFunctionCalls) {
      const finalResponse = await ai.models.generateContent({
        model,
        contents: prompt,
        config: buildGeminiGenerateContentConfig(sysInstruction, model, undefined, {
          googleSearchGroundingEnabled: config.googleSearchGroundingEnabled,
        }),
      });

      if (!finalResponse.text) {
        throw new Error("Gemini returned an empty structured response.");
      }

      return {
        text: finalResponse.text,
        groundingSources: mergeGroundingSources(
          getGoogleSearchGroundingSources(response),
          getGoogleSearchGroundingSources(finalResponse),
        ),
        usage: mergeUsageMetadata(
          toGeminiResultUsage(response),
          toGeminiResultUsage(finalResponse),
        ),
        toolResults,
      };
    }

    if (!response.text) {
      throw new Error("Gemini returned an empty response.");
    }

    return {
      text: response.text,
      groundingSources: getGoogleSearchGroundingSources(response),
      usage: toGeminiResultUsage(response),
      toolResults,
    };
  };
}
