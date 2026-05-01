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

import { createHash } from "node:crypto";

import {
  isSupportedLanguage,
  type SupportedLanguageCode,
} from "@/lib/google-services/supported-languages";
import { fetchWithTimeout } from "@/lib/security/request-utils";
import { formatProviderErrorForLog } from "@shared/provider-error-redaction";

export {
  SUPPORTED_LANGUAGES,
  getSupportedLanguages,
  isSupportedLanguage,
  type SupportedLanguageCode,
} from "./supported-languages";

/** Input for a translation request. */
export interface TranslationRequest {
  /** The text content to translate. */
  text: string;
  /** Target language code (ISO 639-1). */
  targetLanguage: SupportedLanguageCode;
  /** Source language code. Defaults to 'en' (English). */
  sourceLanguage?: SupportedLanguageCode;
}

/** Result of a translation operation. */
export interface TranslationResult {
  /** The translated text. */
  translatedText: string;
  /** The source language detected or specified. */
  sourceLanguage: string;
  /** The target language used. */
  targetLanguage: string;
  /** Whether the translation was successful. */
  success: boolean;
  /** Error message if translation failed. */
  error?: string;
  /** Whether a cached/fallback response was used. */
  usedFallback: boolean;
}

/** In-memory translation cache to reduce API calls for repeated content. */
const translationCache = new Map<string, TranslationResult>();

const TRANSLATION_CACHE_MAX_SIZE = 500;
const TRANSLATION_MAX_TEXT_LENGTH = 5000;
const TRANSLATION_FETCH_TIMEOUT_MS = 8_000;

/**
 * Build a cache key for translation requests.
 */
export function buildTranslationCacheKey(
  text: string,
  targetLanguage: string,
  sourceLanguage: string,
): string {
  return createHash("sha256").update(`${targetLanguage}:${sourceLanguage}:${text}`).digest("hex");
}

export function resetTranslationCacheForTests() {
  translationCache.clear();
}

/**
 * Resolve the Google Cloud Translation API key from environment.
 *
 * @returns The API key or null if not configured.
 */
export function resolveTranslationApiKey(): string | null {
  const key = process.env.GOOGLE_TRANSLATION_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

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
  options?: {
    apiKey?: string | null;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  },
): Promise<TranslationResult> {
  const sourceLanguage = request.sourceLanguage ?? "en";
  const { text, targetLanguage } = request;

  // Validation
  if (!text.trim()) {
    return {
      translatedText: "",
      sourceLanguage,
      targetLanguage,
      success: false,
      error: "Text is required for translation.",
      usedFallback: false,
    };
  }

  if (text.length > TRANSLATION_MAX_TEXT_LENGTH) {
    return {
      translatedText: "",
      sourceLanguage,
      targetLanguage,
      success: false,
      error: `Text exceeds maximum length of ${TRANSLATION_MAX_TEXT_LENGTH} characters.`,
      usedFallback: false,
    };
  }

  if (!isSupportedLanguage(targetLanguage)) {
    return {
      translatedText: "",
      sourceLanguage,
      targetLanguage,
      success: false,
      error: `Unsupported target language: ${targetLanguage}`,
      usedFallback: false,
    };
  }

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
  const cacheKey = buildTranslationCacheKey(text, targetLanguage, sourceLanguage);
  const cached = translationCache.get(cacheKey);
  if (cached) {
    return { ...cached, usedFallback: false };
  }

  // Resolve API key
  const apiKey = options?.apiKey ?? resolveTranslationApiKey();
  if (!apiKey) {
    return {
      translatedText: text,
      sourceLanguage,
      targetLanguage,
      success: false,
      error: "Google Cloud Translation API key is not configured.",
      usedFallback: true,
    };
  }

  // Make API call
  const fetchImpl = options?.fetchImpl ?? fetch;
  try {
    const response = await fetchWithTimeout(
      fetchImpl,
      `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: text,
          source: sourceLanguage,
          target: targetLanguage,
          format: "text",
        }),
      },
      options?.timeoutMs ?? TRANSLATION_FETCH_TIMEOUT_MS,
    );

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
      return {
        translatedText: text,
        sourceLanguage,
        targetLanguage,
        success: false,
        error: `Translation API returned status ${response.status}`,
        usedFallback: true,
      };
    }

    const data = (await response.json()) as {
      data?: {
        translations?: Array<{
          translatedText?: string;
          detectedSourceLanguage?: string;
        }>;
      };
    };

    const translatedText = data.data?.translations?.[0]?.translatedText;
    if (!translatedText) {
      return {
        translatedText: text,
        sourceLanguage,
        targetLanguage,
        success: false,
        error: "Translation API returned empty result.",
        usedFallback: true,
      };
    }

    const result: TranslationResult = {
      translatedText,
      sourceLanguage: data.data?.translations?.[0]?.detectedSourceLanguage ?? sourceLanguage,
      targetLanguage,
      success: true,
      usedFallback: false,
    };

    // Update cache with eviction
    if (translationCache.size >= TRANSLATION_CACHE_MAX_SIZE) {
      const firstKey = translationCache.keys().next().value;
      if (firstKey) translationCache.delete(firstKey);
    }
    translationCache.set(cacheKey, result);

    return result;
  } catch (error) {
    console.error(
      "[TranslationService] Translation error:",
      formatProviderErrorForLog(error, {
        provider: "google_cloud_translation_v2",
        operation: "translateText",
      }),
    );
    return {
      translatedText: text,
      sourceLanguage,
      targetLanguage,
      success: false,
      error: error instanceof Error ? error.message : "Unknown translation error",
      usedFallback: true,
    };
  }
}
