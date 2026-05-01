import {
  GoogleGenAI,
  Type,
  HarmCategory,
  HarmBlockThreshold,
  ThinkingLevel,
  FunctionCallingConfigMode,
  type Content,
  type FunctionCall,
  type FunctionDeclaration,
  type GenerateContentResponse,
  type Part,
} from "@google/genai";
import { formatProviderErrorForLog } from "@shared/provider-error-redaction";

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
  groundingSources?: AssistantResponse["runtime"]["groundingSources"];
  resultText: string | null;
  usage?: AssistantUsageSummary;
};

type ProcessModelChainAttemptsArgs = {
  availabilityService: GeminiModelAvailabilityService;
  costTracker: CostTracker;
  generateText: GeminiGenerateText;
  functionToolset?: AssistantFunctionToolset;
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
  functionToolset?: AssistantFunctionToolset;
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

function getDeclaredFunctionNames(functionDeclarations: FunctionDeclaration[]) {
  return functionDeclarations
    .map((tool) => tool.name)
    .filter((name): name is string => typeof name === "string" && name.trim().length > 0);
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

export function buildGeminiGenerateContentConfig(
  systemInstruction: string | undefined,
  model: string,
  functionToolset?: AssistantFunctionToolset,
  options?: {
    googleSearchGroundingEnabled?: boolean;
  },
) {
  const isGemini3 = isGeminiThreeModel(model);
  const googleSearchGroundingEnabled = isGemini3 && options?.googleSearchGroundingEnabled === true;
  const functionDeclarations = functionToolset?.declarations ?? [];
  const functionNames = getDeclaredFunctionNames(functionDeclarations);
  const tools = [
    ...(googleSearchGroundingEnabled ? [{ googleSearch: {} }] : []),
    ...(functionNames.length > 0 ? [{ functionDeclarations }] : []),
  ];

  return {
    systemInstruction,
    temperature: isGemini3 ? 1.0 : 0.2,
    responseMimeType: "application/json",
    responseJsonSchema: internalGeminiResponseSchema,
    tools: tools.length > 0 ? tools : undefined,
    toolConfig:
      googleSearchGroundingEnabled || functionNames.length > 0
        ? {
            ...(googleSearchGroundingEnabled ? { includeServerSideToolInvocations: true } : {}),
            ...(functionNames.length > 0
              ? {
                  functionCallingConfig: {
                    mode: FunctionCallingConfigMode.AUTO,
                    allowedFunctionNames: functionNames,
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

function normalizeFunctionCall(functionCall: FunctionCall, index: number) {
  const name = functionCall.name?.trim();

  return {
    id: functionCall.id ?? `assistant-tool-${index}`,
    name: name && name.length > 0 ? name : "unknown_tool",
    args: functionCall.args ?? {},
  };
}

function toFunctionResponsePart(
  call: ReturnType<typeof normalizeFunctionCall>,
  result: AssistantFunctionToolExecution,
): Part {
  return {
    functionResponse: {
      id: call.id,
      name: call.name,
      response: {
        output: {
          toolName: result.toolName,
          success: result.success,
          data: result.data,
        },
        ...(result.error ? { error: result.error } : {}),
      },
    },
  };
}

export async function executeAssistantFunctionCalls(
  functionCalls: FunctionCall[] | undefined,
  functionToolset: AssistantFunctionToolset | undefined,
) {
  if (!functionCalls?.length || !functionToolset) {
    return { parts: [] as Part[], results: [] as AssistantFunctionToolExecution[] };
  }

  const allowedToolNames = new Set(functionToolset.declarations.map((tool) => tool.name));
  const results: AssistantFunctionToolExecution[] = [];
  const parts: Part[] = [];

  for (const [index, functionCall] of functionCalls.entries()) {
    const call = normalizeFunctionCall(functionCall, index);
    const result = allowedToolNames.has(call.name)
      ? await functionToolset.execute(call.name, call.args)
      : {
          toolName: call.name,
          success: false,
          data: null,
          error: "Unknown assistant tool requested.",
        };

    results.push(result);
    parts.push(toFunctionResponsePart(call, result));
  }

  return { parts, results };
}

function createGeminiGenerateText(config: GeminiRuntimeConfig): GeminiGenerateText {
  const ai = getSharedGenAIClient(config);

  return async (model, prompt, sysInstruction, functionToolset) => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: buildGeminiGenerateContentConfig(sysInstruction, model, functionToolset, {
        googleSearchGroundingEnabled: config.googleSearchGroundingEnabled,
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
  functionToolset,
  generateText,
  modelToTry,
  prompt,
}: {
  functionToolset?: AssistantFunctionToolset;
  generateText: GeminiGenerateText;
  modelToTry: string;
  prompt: ReturnType<typeof buildAssistantPrompt>;
}) {
  return retryGeminiCall(
    () => generateText(modelToTry, prompt.prompt, prompt.systemInstruction, functionToolset),
    {
      maxAttempts: GEMINI_RETRY_ATTEMPTS,
    },
  );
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
  functionToolset,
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
      const result = await runSingleModelGenerationAttempt({
        functionToolset,
        generateText,
        modelToTry,
        prompt,
      });
      generation.usage = recordModelUsage(costTracker, modelToTry, result);
      generation.groundingSources = result.groundingSources;
      availabilityService.markModelSuccess(modelToTry);
      generation.resultText = result.text;
      generation.finalModel = modelToTry;
      return;
    } catch (error) {
      console.error(
        "[AssistantRuntime] Gemini generation error:",
        formatProviderErrorForLog(error, {
          provider: "gemini",
          operation: `generateContent:${modelToTry}`,
        }),
      );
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
  functionToolset,
  generateText,
  modelChain,
  policyChain,
  prompt,
}: {
  availabilityService: GeminiModelAvailabilityService;
  costTracker: CostTracker;
  functionToolset?: AssistantFunctionToolset;
  generateText: GeminiGenerateText;
  modelChain: readonly string[];
  policyChain: ReturnType<typeof buildGeminiModelPolicyChain>;
  prompt: ReturnType<typeof buildAssistantPrompt>;
}): Promise<GeminiGenerationAttempt> {
  const generation = createEmptyGenerationAttempt();
  await processModelChainAttempts({
    availabilityService,
    costTracker,
    functionToolset,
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
      groundingSources: generation.groundingSources,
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
        functionToolset?: AssistantFunctionToolset;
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
        functionToolset?: AssistantFunctionToolset;
      }
    | undefined;
  config: GeminiRuntimeConfig;
}) {
  const dependencies = resolveGeminiDependencies(options, config);
  const prompt = buildAssistantPrompt(question, draftResponse, options?.requestContext);
  const modelChain = config.modelChain;

  return {
    ...dependencies,
    functionToolset: options?.functionToolset,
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

export async function maybeEnhanceAssistantResponse(
  question: string,
  draftResponse: AssistantResponse,
  options?: MaybeEnhanceOptions,
) {
  const config = options?.config ?? createGeminiRuntimeConfig();

  if (!config.apiKey) {
    return createTemplateRuntimeResponse(draftResponse, [], "missing_api_key");
  }

  const {
    generateText,
    availabilityService,
    costTracker,
    functionToolset,
    prompt,
    modelChain,
    policyChain,
  } = buildGenerationInputs({
    question,
    draftResponse,
    options,
    config,
  });
  availabilityService.resetTurn();

  const generation = await runModelChainGeneration({
    availabilityService,
    costTracker,
    functionToolset,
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
