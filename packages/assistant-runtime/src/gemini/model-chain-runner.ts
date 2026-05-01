import { formatProviderErrorForLog } from "@shared/provider-error-redaction";

import { calculateCost } from "../cost-tracker";
import type { CostTracker } from "../cost-tracker";
import type { GeminiModelAvailabilityService } from "../gemini-model-availability";
import {
  classifyGeminiFailureKind,
  resolveGeminiFailureAction,
  resolveGeminiFailureTransition,
  resolveGeminiModelPolicy,
} from "../gemini-model-policy";
import type { buildGeminiModelPolicyChain } from "../gemini-model-policy";
import { retryGeminiCall } from "../gemini-retry";
import { classifyGeminiFailure } from "../runtime";
import { GEMINI_RETRY_ATTEMPTS } from "./config";
import type {
  AssistantFunctionToolset,
  AssistantUsageSummary,
  GeminiGenerateText,
  GeminiGenerationAttempt,
  GeminiResult,
} from "./runtime-response";

type AssistantPrompt = {
  prompt: string;
  systemInstruction?: string;
};

type ProcessModelChainAttemptsArgs = {
  availabilityService: GeminiModelAvailabilityService;
  costTracker: CostTracker;
  generateText: GeminiGenerateText;
  functionToolset?: AssistantFunctionToolset;
  modelChain: readonly string[];
  policyChain: ReturnType<typeof buildGeminiModelPolicyChain>;
  prompt: AssistantPrompt;
  generation: GeminiGenerationAttempt;
};

export function createEmptyGenerationAttempt(): GeminiGenerationAttempt {
  return {
    attemptedModels: [],
    finalModel: null,
    resultText: null,
    failureReason: undefined,
    usage: undefined,
  };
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
  prompt: AssistantPrompt;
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

export async function runModelChainGeneration({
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
  prompt: AssistantPrompt;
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
