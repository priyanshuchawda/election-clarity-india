import type {
  AssistantResponse,
  AssistantRuntimeFailureReason,
  AssistantRuntimeMetadata,
} from "@/lib/ai/types";

const PRIMARY_GEMINI_MODEL = "gemini-3-flash-preview";
const FALLBACK_GEMINI_MODEL = "gemini-2.5-flash";

import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";

export interface GeminiRuntimeConfig {
  apiKey: string;
  primaryModel: string;
  fallbackModel: string;
  modelChain: [string, string];
}

export function getGeminiRuntimeConfig(): GeminiRuntimeConfig {
  const runtimeEnvironment = getValidatedRuntimeEnvironment();

  return {
    apiKey: runtimeEnvironment.geminiApiKey ?? "",
    primaryModel: PRIMARY_GEMINI_MODEL,
    fallbackModel: FALLBACK_GEMINI_MODEL,
    modelChain: [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL],
  };
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return JSON.stringify(error);
}

export function classifyGeminiFailure(
  error: unknown,
): AssistantRuntimeFailureReason {
  const message = getErrorMessage(error);

  if (
    /RESOURCE_EXHAUSTED|quota|429|rate limit/i.test(message)
  ) {
    return "quota";
  }

  if (
    /UNAVAILABLE|503|high demand|overloaded|capacity/i.test(message)
  ) {
    return "capacity";
  }

  if (
    /401|403|API_KEY_INVALID|PERMISSION_DENIED|UNAUTHENTICATED|forbidden|invalid api key|credentials/i.test(
      message,
    )
  ) {
    return "invalid_config";
  }

  if (
    /NOT_FOUND|unsupported model|model .* not found|FAILED_PRECONDITION/i.test(
      message,
    )
  ) {
    return "terminal";
  }

  if (
    /500|502|504|INTERNAL|DEADLINE_EXCEEDED|ECONNRESET|ETIMEDOUT|fetch failed|temporar/i.test(
      message,
    )
  ) {
    return "retryable";
  }

  return "unknown";
}

export function shouldAttemptFallback(
  reason: AssistantRuntimeFailureReason,
) {
  return (
    reason === "capacity" ||
    reason === "quota" ||
    reason === "retryable" ||
    reason === "terminal" ||
    reason === "unknown"
  );
}

export function withAssistantRuntime(
  response: AssistantResponse,
  runtime: AssistantRuntimeMetadata,
): AssistantResponse {
  return {
    ...response,
    usedLiveModel:
      runtime.source === "primary" || runtime.source === "fallback",
    runtime,
  };
}
