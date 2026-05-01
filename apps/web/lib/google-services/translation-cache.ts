import { createHash } from "node:crypto";

import type { TranslationResult } from "@/lib/google-services/translation-types";

/** In-memory translation cache to reduce API calls for repeated content. */
const translationCache = new Map<string, TranslationResult>();

const TRANSLATION_CACHE_MAX_SIZE = 500;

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

export function getCachedTranslation(text: string, targetLanguage: string, sourceLanguage: string) {
  const cached = translationCache.get(
    buildTranslationCacheKey(text, targetLanguage, sourceLanguage),
  );

  return cached ? { ...cached, usedFallback: false } : null;
}

export function cacheTranslationResult({
  text,
  targetLanguage,
  sourceLanguage,
  result,
}: {
  text: string;
  targetLanguage: string;
  sourceLanguage: string;
  result: TranslationResult;
}) {
  if (translationCache.size >= TRANSLATION_CACHE_MAX_SIZE) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey) translationCache.delete(firstKey);
  }

  translationCache.set(buildTranslationCacheKey(text, targetLanguage, sourceLanguage), result);
}

export function resetTranslationCacheForTests() {
  translationCache.clear();
}
