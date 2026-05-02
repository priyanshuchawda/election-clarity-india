import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
export {
  classifyGeminiFailure,
  createGeminiRuntimeConfig,
  isLiveAssistantRuntimeSource,
  shouldAttemptFallback,
  withAssistantRuntime,
  type GeminiRuntimeConfig,
} from "@assistant-runtime";

import {
  createGeminiRuntimeConfig,
  type GeminiModelChain,
  type GeminiRuntimeConfig,
} from "@assistant-runtime";

function toGeminiModelChain(models: string[]): GeminiModelChain | undefined {
  const [primaryModel, fallbackModel, ...remainingModels] = models;

  if (!primaryModel || !fallbackModel) {
    return undefined;
  }

  return [primaryModel, fallbackModel, ...remainingModels];
}

export function getGeminiRuntimeConfig(): GeminiRuntimeConfig {
  const runtimeEnvironment = getValidatedRuntimeEnvironment();

  return createGeminiRuntimeConfig({
    apiKey: runtimeEnvironment.geminiApiKey ?? "",
    modelChain: toGeminiModelChain(runtimeEnvironment.geminiModelChain),
    googleSearchGroundingEnabled: runtimeEnvironment.geminiGoogleSearchGroundingEnabled,
  });
}
