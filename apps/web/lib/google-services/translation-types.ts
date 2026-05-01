import type { SupportedLanguageCode } from "@/lib/google-services/supported-languages";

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

/** Runtime dependencies for the provider request boundary. */
export interface TranslationProviderOptions {
  apiKey?: string | null;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}
