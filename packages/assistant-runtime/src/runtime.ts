import type {
  AssistantResponse,
  AssistantRuntimeFailureReason,
  AssistantRuntimeMetadata,
} from "./types";

const PRIMARY_GEMINI_MODEL = "gemini-3.1-flash-lite-preview";
const FALLBACK_GEMINI_MODEL = "gemini-3-flash-preview";
const FINAL_FALLBACK_GEMINI_MODEL = "gemini-flash-lite-latest";

export type GeminiModelChain = readonly [string, string, ...string[]];

export interface GeminiRuntimeConfig {
  apiKey: string;
  primaryModel: string;
  fallbackModel: string;
  modelChain: GeminiModelChain;
  googleSearchGroundingEnabled: boolean;
}

export function createGeminiRuntimeConfig(
  overrides?: Partial<
    Pick<
      GeminiRuntimeConfig,
      "apiKey" | "primaryModel" | "fallbackModel" | "modelChain" | "googleSearchGroundingEnabled"
    >
  >,
): GeminiRuntimeConfig {
  const defaultPrimaryModel = overrides?.primaryModel ?? PRIMARY_GEMINI_MODEL;
  const defaultFallbackModel = overrides?.fallbackModel ?? FALLBACK_GEMINI_MODEL;
  const modelChain = overrides?.modelChain ?? [
    defaultPrimaryModel,
    defaultFallbackModel,
    FINAL_FALLBACK_GEMINI_MODEL,
  ];
  const primaryModel = overrides?.primaryModel ?? modelChain[0];
  const fallbackModel = overrides?.fallbackModel ?? modelChain[1];

  return {
    apiKey: overrides?.apiKey ?? "",
    primaryModel,
    fallbackModel,
    modelChain,
    googleSearchGroundingEnabled: overrides?.googleSearchGroundingEnabled ?? false,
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

export function classifyGeminiFailure(error: unknown): AssistantRuntimeFailureReason {
  const message = getErrorMessage(error);

  if (/RESOURCE_EXHAUSTED|quota|429|rate limit/i.test(message)) {
    return "quota";
  }

  if (/UNAVAILABLE|503|high demand|overloaded|capacity/i.test(message)) {
    return "capacity";
  }

  if (
    /401|403|API_KEY_INVALID|PERMISSION_DENIED|UNAUTHENTICATED|forbidden|invalid api key|credentials/i.test(
      message,
    )
  ) {
    return "invalid_config";
  }

  if (/NOT_FOUND|unsupported model|model .* not found|FAILED_PRECONDITION/i.test(message)) {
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

export function shouldAttemptFallback(reason: AssistantRuntimeFailureReason) {
  return (
    reason === "capacity" ||
    reason === "quota" ||
    reason === "retryable" ||
    reason === "terminal" ||
    reason === "unknown"
  );
}

export function isLiveAssistantRuntimeSource(source: AssistantRuntimeMetadata["source"]) {
  return source === "primary" || source === "fallback";
}

export function withAssistantRuntime(
  response: AssistantResponse,
  runtime: AssistantRuntimeMetadata,
): AssistantResponse {
  return {
    ...response,
    usedLiveModel: isLiveAssistantRuntimeSource(runtime.source),
    runtime,
  };
}
