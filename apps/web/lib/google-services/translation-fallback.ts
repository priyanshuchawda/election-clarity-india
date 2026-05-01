import { ProviderTimeoutError } from "@/lib/security/request-utils";

import type { TranslationResult } from "@/lib/google-services/translation-types";

export function createTranslationFailure({
  text,
  sourceLanguage,
  targetLanguage,
  error,
}: {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  error: string;
}): TranslationResult {
  return {
    translatedText: text,
    sourceLanguage,
    targetLanguage,
    success: false,
    error,
    usedFallback: true,
  };
}

export function mapProviderErrorToPublicMessage(error: unknown) {
  if (error instanceof ProviderTimeoutError) {
    return error.message;
  }

  return "Translation provider request failed.";
}
