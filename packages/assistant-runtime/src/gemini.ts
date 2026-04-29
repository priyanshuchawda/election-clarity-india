import { GoogleGenAI, Type, HarmCategory, HarmBlockThreshold, ThinkingLevel } from "@google/genai";

import { buildAssistantPrompt } from "./prompts";
import { parseAssistantModelResponse } from "./schemas";
import {
  classifyGeminiFailure,
  createGeminiRuntimeConfig,
  withAssistantRuntime,
  type GeminiRuntimeConfig,
} from "./runtime";
import type { AssistantRequest, AssistantResponse } from "./types";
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
    mode: {
      type: Type.STRING,
      enum: ["guide", "timeline", "scenario", "candidate_record", "myth_check", "refusal"],
    },
    title: { type: Type.STRING },
    summary: { type: Type.STRING },
    steps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      minItems: 1,
    },
    citations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          url: { type: Type.STRING },
        },
        required: ["label", "url"],
      },
      minItems: 1,
    },
    lastUpdated: { type: Type.STRING },
    safetyNotice: { type: Type.STRING },
  },
  required: ["mode", "title", "summary", "steps", "citations", "lastUpdated", "safetyNotice"],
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
const GEMINI_RETRY_ATTEMPTS = 3;
const GEMINI_THINKING_BUDGET = 1024;

type AssistantUsageSummary = {
  inputTokens: number;
  outputTokens: number;
  totalCostUSD: number;
};

type GeminiGenerationAttempt = {
  attemptedModels: string[];
  failureReason?: ReturnType<typeof classifyGeminiFailure>;
  finalModel: string | null;
  resultText: string | null;
  usage?: AssistantUsageSummary;
};

type ProcessModelChainAttemptsArgs = {
  availabilityService: GeminiModelAvailabilityService;
  costTracker: CostTracker;
  generateText: GeminiGenerateText;
  modelChain: readonly string[];
  policyChain: ReturnType<typeof buildGeminiModelPolicyChain>;
  prompt: ReturnType<typeof buildAssistantPrompt>;
  generation: GeminiGenerationAttempt;
};

type MaybeEnhanceOptions = {
  config?: GeminiRuntimeConfig;
  generateText?: GeminiGenerateText;
  availabilityService?: GeminiModelAvailabilityService;
  costTracker?: CostTracker;
  requestContext?: AssistantRequest;
};

function createEmptyGenerationAttempt(): GeminiGenerationAttempt {
  return {
    attemptedModels: [],
    finalModel: null,
    resultText: null,
    failureReason: undefined,
    usage: undefined,
  };
}

function getSharedGenAIClient(config: GeminiRuntimeConfig): GoogleGenAI {
  if (sharedGenAIClient && sharedGenAIConfigKey === config.apiKey) {
    return sharedGenAIClient;
  }
  sharedGenAIClient = new GoogleGenAI({ apiKey: config.apiKey });
  sharedGenAIConfigKey = config.apiKey;
  return sharedGenAIClient;
}

function isGeminiThreeModel(model: string) {
  return model.includes("gemini-3");
}

function toGeminiUsageSummary(
  model: string,
  result: GeminiResult,
): AssistantUsageSummary | undefined {
  if (!result.usage) {
    return undefined;
  }

  return {
    inputTokens: result.usage.promptTokenCount,
    outputTokens: result.usage.candidatesTokenCount,
    totalCostUSD: calculateCost(model, {
      inputTokens: result.usage.promptTokenCount,
      outputTokens: result.usage.candidatesTokenCount,
    }),
  };
}

function buildGenerateContentConfig(systemInstruction: string | undefined, model: string) {
  const isGemini3 = isGeminiThreeModel(model);
  return {
    systemInstruction,
    temperature: isGemini3 ? 1.0 : 0.2,
    responseMimeType: "application/json",
    responseJsonSchema: internalGeminiResponseSchema,
    tools: isGemini3 ? [{ googleSearch: {} }] : undefined,
    toolConfig: isGemini3 ? { includeServerSideToolInvocations: true } : undefined,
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

function createGeminiGenerateText(config: GeminiRuntimeConfig): GeminiGenerateText {
  const ai = getSharedGenAIClient(config);

  return async (model, prompt, sysInstruction) => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: buildGenerateContentConfig(sysInstruction, model),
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

function toCitationKey(url: string) {
  return url.trim().toLowerCase();
}

function canonicalizeGroundedModelResponse(resultText: string, draftResponse: AssistantResponse) {
  const rawOutput = JSON.parse(resultText);
  const modelResponse = parseAssistantModelResponse(rawOutput);
  const allowedCitationsByUrl = new Map(
    draftResponse.citations.map((citation) => [toCitationKey(citation.url), citation]),
  );
  const canonicalCitations = modelResponse.citations.map((citation) => {
    const allowedCitation = allowedCitationsByUrl.get(toCitationKey(citation.url));

    if (!allowedCitation) {
      throw new Error("Assistant model response cited a source outside the retrieved records.");
    }

    return allowedCitation;
  });
  const uniqueCanonicalCitations = Array.from(
    new Map(canonicalCitations.map((citation) => [toCitationKey(citation.url), citation])).values(),
  );

  if (modelResponse.mode !== draftResponse.mode) {
    throw new Error("Assistant model response changed the routed mode.");
  }

  if (modelResponse.steps.some((step) => step.trim().length === 0)) {
    throw new Error("Assistant model response included an empty step.");
  }

  if (uniqueCanonicalCitations.length === 0) {
    throw new Error("Assistant model response did not cite retrieved official records.");
  }

  return parseAssistantModelResponse({
    ...modelResponse,
    mode: draftResponse.mode,
    citations: uniqueCanonicalCitations,
    lastUpdated: draftResponse.lastUpdated,
    safetyNotice: draftResponse.safetyNotice,
  });
}

function shouldTryNextModel(
  availabilityService: GeminiModelAvailabilityService,
  model: string,
  fallbackAction: ReturnType<typeof resolveGeminiFailureAction>,
) {
  const failedModelHealth = availabilityService.getModelHealth(model);
  return fallbackAction === "silent" || failedModelHealth.status !== "healthy";
}

function markStickyRetryAttempt(
  availabilityService: GeminiModelAvailabilityService,
  model: string,
) {
  const modelHealth = availabilityService.getModelHealth(model);
  if (modelHealth.status === "sticky_retry") {
    availabilityService.consumeStickyAttempt(model);
  }
}

function recordModelUsage(
  costTracker: CostTracker,
  modelToTry: string,
  result: GeminiResult,
): AssistantUsageSummary | undefined {
  if (!result.usage) {
    return undefined;
  }

  costTracker.recordUsage(modelToTry, {
    inputTokens: result.usage.promptTokenCount,
    outputTokens: result.usage.candidatesTokenCount,
  });

  const usage = toGeminiUsageSummary(modelToTry, result);
  if (usage) {
    console.info(
      `[AssistantRuntime] Model usage recorded: model=${modelToTry} input=${usage.inputTokens} output=${usage.outputTokens} costUSD=$${usage.totalCostUSD.toFixed(6)}`,
    );
  }

  return usage;
}

async function runSingleModelGenerationAttempt({
  generateText,
  modelToTry,
  prompt,
}: {
  generateText: GeminiGenerateText;
  modelToTry: string;
  prompt: ReturnType<typeof buildAssistantPrompt>;
}) {
  return retryGeminiCall(() => generateText(modelToTry, prompt.prompt, prompt.systemInstruction), {
    maxAttempts: GEMINI_RETRY_ATTEMPTS,
  });
}

function handleModelGenerationFailure({
  availabilityService,
  modelToTry,
  error,
  policyChain,
}: {
  availabilityService: GeminiModelAvailabilityService;
  modelToTry: string;
  error: unknown;
  policyChain: ReturnType<typeof buildGeminiModelPolicyChain>;
}) {
  const failureReason = classifyGeminiFailure(error);
  const failureKind = classifyGeminiFailureKind(error);
  const policy = resolveGeminiModelPolicy(policyChain, modelToTry);
  const fallbackAction = resolveGeminiFailureAction(policy, failureKind);
  const transition = resolveGeminiFailureTransition(policy, failureKind);

  availabilityService.markModelFailure(modelToTry, error, { transition });

  return {
    failureReason,
    shouldContinue: shouldTryNextModel(availabilityService, modelToTry, fallbackAction),
  };
}

async function processModelChainAttempts({
  availabilityService,
  costTracker,
  generateText,
  modelChain,
  policyChain,
  prompt,
  generation,
}: ProcessModelChainAttemptsArgs) {
  while (generation.attemptedModels.length < modelChain.length) {
    const modelToTry = availabilityService.selectFirstAvailableModel(modelChain, {
      attemptedModels: new Set(generation.attemptedModels),
    });
    if (!modelToTry) return;

    generation.attemptedModels.push(modelToTry);
    markStickyRetryAttempt(availabilityService, modelToTry);

    try {
      const result = await runSingleModelGenerationAttempt({ generateText, modelToTry, prompt });
      generation.usage = recordModelUsage(costTracker, modelToTry, result);
      availabilityService.markModelSuccess(modelToTry);
      generation.resultText = result.text;
      generation.finalModel = modelToTry;
      return;
    } catch (error) {
      console.error("[AssistantRuntime] Gemini generation error:", error);
      const failure = handleModelGenerationFailure({
        availabilityService,
        modelToTry,
        error,
        policyChain,
      });
      generation.failureReason = failure.failureReason;
      if (!failure.shouldContinue) {
        const hasUnattemptedModels = generation.attemptedModels.length < modelChain.length;
        if (hasUnattemptedModels && generation.failureReason !== "invalid_config") {
          continue;
        }

        return;
      }
    }
  }
}

async function runModelChainGeneration({
  availabilityService,
  costTracker,
  generateText,
  modelChain,
  policyChain,
  prompt,
}: {
  availabilityService: GeminiModelAvailabilityService;
  costTracker: CostTracker;
  generateText: GeminiGenerateText;
  modelChain: readonly string[];
  policyChain: ReturnType<typeof buildGeminiModelPolicyChain>;
  prompt: ReturnType<typeof buildAssistantPrompt>;
}): Promise<GeminiGenerationAttempt> {
  const generation = createEmptyGenerationAttempt();
  await processModelChainAttempts({
    availabilityService,
    costTracker,
    generateText,
    modelChain,
    policyChain,
    prompt,
    generation,
  });
  return generation;
}

function createTemplateRuntimeResponse(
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
    },
  );
}

function resolveGeminiDependencies(
  options:
    | {
        generateText?: GeminiGenerateText;
        availabilityService?: GeminiModelAvailabilityService;
        costTracker?: CostTracker;
        requestContext?: AssistantRequest;
      }
    | undefined,
  config: GeminiRuntimeConfig,
) {
  return {
    generateText: options?.generateText ?? createGeminiGenerateText(config),
    availabilityService: options?.availabilityService ?? createGeminiModelAvailabilityService(),
    costTracker: options?.costTracker ?? new CostTracker(),
  };
}

function buildGenerationInputs({
  question,
  draftResponse,
  options,
  config,
}: {
  question: string;
  draftResponse: AssistantResponse;
  options:
    | {
        generateText?: GeminiGenerateText;
        availabilityService?: GeminiModelAvailabilityService;
        costTracker?: CostTracker;
        requestContext?: AssistantRequest;
      }
    | undefined;
  config: GeminiRuntimeConfig;
}) {
  const dependencies = resolveGeminiDependencies(options, config);
  const prompt = buildAssistantPrompt(question, draftResponse, options?.requestContext);
  const modelChain = config.modelChain;

  return {
    ...dependencies,
    prompt,
    modelChain,
    policyChain: buildGeminiModelPolicyChain(modelChain),
  };
}

function buildNarratedOrTemplateResponse({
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
      error,
      "Raw Output:",
      generation.resultText,
    );
    return createTemplateRuntimeResponse(draftResponse, generation.attemptedModels, "unknown");
  }
}

export async function maybeEnhanceAssistantResponse(
  question: string,
  draftResponse: AssistantResponse,
  options?: MaybeEnhanceOptions,
) {
  const config = options?.config ?? createGeminiRuntimeConfig();

  if (!config.apiKey) {
    return createTemplateRuntimeResponse(draftResponse, [], "missing_api_key");
  }

  const { generateText, availabilityService, costTracker, prompt, modelChain, policyChain } =
    buildGenerationInputs({
      question,
      draftResponse,
      options,
      config,
    });
  availabilityService.resetTurn();

  const generation = await runModelChainGeneration({
    availabilityService,
    costTracker,
    generateText,
    modelChain,
    policyChain,
    prompt,
  });

  if (generation.resultText && generation.finalModel) {
    return buildNarratedOrTemplateResponse({
      draftResponse,
      generation: {
        ...generation,
        finalModel: generation.finalModel,
        resultText: generation.resultText,
      },
      primaryModel: config.primaryModel,
    });
  }

  return createTemplateRuntimeResponse(
    draftResponse,
    generation.attemptedModels,
    generation.failureReason ?? "capacity",
  );
}
