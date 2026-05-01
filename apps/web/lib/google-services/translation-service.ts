/**
 * Google Cloud Translation API v2 — Server-Side Translation Service
 *
 * Provides multi-language translation for Indian election education content.
 * Supports 10+ Indian languages via the Google Cloud Translation API.
 * All API calls are server-side to keep the Translation API key secure.
 *
 * @module google-services/translation-service
 * @see https://cloud.google.com/translate/docs/reference/rest/v2/translations/translate
 */

import {
  cacheTranslationResult,
  getCachedTranslation,
} from "@/lib/google-services/translation-cache";
import {
  createTranslationFailure,
  mapProviderErrorToPublicMessage,
} from "@/lib/google-services/translation-fallback";
import {
  requestGoogleTranslation,
  resolveTranslationApiKey,
} from "@/lib/google-services/translation-provider-client";
import { parseTranslationResponse } from "@/lib/google-services/translation-response-parser";
import type {
  TranslationProviderOptions,
  TranslationRequest,
  TranslationResult,
} from "@/lib/google-services/translation-types";
import { validateTranslationRequest } from "@/lib/google-services/translation-validation";
import { formatProviderErrorForLog } from "@shared/provider-error-redaction";

export { buildTranslationCacheKey, resetTranslationCacheForTests } from "./translation-cache";
export {
  SUPPORTED_LANGUAGES,
  getSupportedLanguages,
  isSupportedLanguage,
  type SupportedLanguageCode,
} from "./supported-languages";
export { resolveTranslationApiKey } from "./translation-provider-client";
export type {
  TranslationProviderOptions,
  TranslationRequest,
  TranslationResult,
} from "./translation-types";

/**
 * Translate text using the Google Cloud Translation API v2.
 *
 * Makes a server-side call to the Translation API to keep the API key secure.
 * Includes caching for repeated translations and graceful fallback handling.
 *
 * @param request - The translation request with text, target, and source language.
 * @param options - Optional configuration for API key and fetch implementation.
 * @returns A TranslationResult with the translated text or error.
 *
 * @example
 * ```typescript
 * const result = await translateText({
 *   text: "How do I register to vote?",
 *   targetLanguage: "hi",
 * });
 * // result.translatedText → "मैं वोट करने के लिए कैसे पंजीकरण करूं?"
 * ```
 */
export async function translateText(
  request: TranslationRequest,
  options?: TranslationProviderOptions,
): Promise<TranslationResult> {
  const validation = validateTranslationRequest(request);
  if (!validation.ok) {
    return validation.result;
  }

  const { text, targetLanguage, sourceLanguage } = validation.request;

  // Same-language passthrough
  if (sourceLanguage === targetLanguage) {
    return {
      translatedText: text,
      sourceLanguage,
      targetLanguage,
      success: true,
      usedFallback: false,
    };
  }

  // Check cache
  const cached = getCachedTranslation(text, targetLanguage, sourceLanguage);
  if (cached) {
    return cached;
  }

  // Resolve API key
  const apiKey = options?.apiKey ?? resolveTranslationApiKey();
  if (!apiKey) {
    return createTranslationFailure({
      text,
      sourceLanguage,
      targetLanguage,
      error: "Google Cloud Translation API key is not configured.",
    });
  }

  // Make API call
  try {
    const response = await requestGoogleTranslation({
      request: validation.request,
      apiKey,
      fetchImpl: options?.fetchImpl,
      timeoutMs: options?.timeoutMs,
    });

    if (!response.ok) {
      console.error(
        "[TranslationService] API error:",
        formatProviderErrorForLog(
          {
            status: response.status,
            statusText: response.statusText,
          },
          {
            provider: "google_cloud_translation_v2",
            operation: "translateText",
          },
        ),
      );
      return createTranslationFailure({
        text,
        sourceLanguage,
        targetLanguage,
        error: `Translation API returned status ${response.status}`,
      });
    }

    const parsed = await parseTranslationResponse(response);
    if (!parsed.ok) {
      return createTranslationFailure({
        text,
        sourceLanguage,
        targetLanguage,
        error: parsed.error,
      });
    }

    const result: TranslationResult = {
      translatedText: parsed.translatedText,
      sourceLanguage: parsed.detectedSourceLanguage ?? sourceLanguage,
      targetLanguage,
      success: true,
      usedFallback: false,
    };

    cacheTranslationResult({ text, targetLanguage, sourceLanguage, result });

    return result;
  } catch (error) {
    console.error(
      "[TranslationService] Translation error:",
      formatProviderErrorForLog(error, {
        provider: "google_cloud_translation_v2",
        operation: "translateText",
      }),
    );
    return createTranslationFailure({
      text,
      sourceLanguage,
      targetLanguage,
      error: mapProviderErrorToPublicMessage(error),
    });
  }
}
