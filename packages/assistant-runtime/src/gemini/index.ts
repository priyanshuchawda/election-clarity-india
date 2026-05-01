import { CostTracker } from "../cost-tracker";
import { createGeminiModelAvailabilityService } from "../gemini-model-availability";
import { buildGeminiModelPolicyChain } from "../gemini-model-policy";
import { buildAssistantPrompt } from "../prompts";
import { createGeminiRuntimeConfig } from "../runtime";
import type { AssistantResponse } from "../types";

import { createGeminiGenerateText } from "./generate-text";
import { runModelChainGeneration } from "./model-chain-runner";
import {
  buildNarratedOrTemplateResponse,
  createTemplateRuntimeResponse,
  type GeminiGenerateText,
  type MaybeEnhanceOptions,
} from "./runtime-response";

export {
  buildGeminiGenerateContentConfig,
  GEMINI_RETRY_ATTEMPTS,
  GEMINI_THINKING_BUDGET,
  getDeclaredFunctionNames,
  isGeminiThreeModel,
} from "./config";
export { canonicalizeGroundedModelResponse } from "./canonicalize";
export { executeAssistantFunctionCalls } from "./function-calls";
export { createGeminiGenerateText } from "./generate-text";
export { runModelChainGeneration } from "./model-chain-runner";
export type {
  AssistantFunctionToolExecution,
  AssistantFunctionToolset,
  AssistantUsageSummary,
  GeminiGenerateText,
  GeminiGenerationAttempt,
  GeminiResult,
  MaybeEnhanceOptions,
} from "./runtime-response";

function resolveGeminiDependencies(
  options:
    | {
        generateText?: GeminiGenerateText;
        availabilityService?: ReturnType<typeof createGeminiModelAvailabilityService>;
        costTracker?: CostTracker;
      }
    | undefined,
  config: ReturnType<typeof createGeminiRuntimeConfig>,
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
  options: MaybeEnhanceOptions | undefined;
  config: ReturnType<typeof createGeminiRuntimeConfig>;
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
