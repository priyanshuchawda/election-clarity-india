import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
export {
  classifyGeminiFailure,
  createGeminiRuntimeConfig,
  isLiveAssistantRuntimeSource,
  shouldAttemptFallback,
  withAssistantRuntime,
  type GeminiRuntimeConfig,
} from "@assistant-runtime";

import { createGeminiRuntimeConfig, type GeminiRuntimeConfig } from "@assistant-runtime";

export function getGeminiRuntimeConfig(): GeminiRuntimeConfig {
  const runtimeEnvironment = getValidatedRuntimeEnvironment();

  return createGeminiRuntimeConfig({
    apiKey: runtimeEnvironment.geminiApiKey ?? "",
    googleSearchGroundingEnabled: runtimeEnvironment.geminiGoogleSearchGroundingEnabled,
  });
}
