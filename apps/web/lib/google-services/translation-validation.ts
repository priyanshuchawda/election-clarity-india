import { isSupportedLanguage } from "@/lib/google-services/supported-languages";
import type {
  TranslationRequest,
  TranslationResult,
} from "@/lib/google-services/translation-types";

export const TRANSLATION_MAX_TEXT_LENGTH = 5000;

export type ValidTranslationRequest = {
  text: string;
  targetLanguage: string;
  sourceLanguage: string;
};

type TranslationValidationResult =
  | {
      ok: true;
      request: ValidTranslationRequest;
    }
  | {
      ok: false;
      result: TranslationResult;
    };

export function validateTranslationRequest(
  request: TranslationRequest,
): TranslationValidationResult {
  const sourceLanguage = request.sourceLanguage ?? "en";
  const { text, targetLanguage } = request;

  if (!text.trim()) {
    return {
      ok: false,
      result: {
        translatedText: "",
        sourceLanguage,
        targetLanguage,
        success: false,
        error: "Text is required for translation.",
        usedFallback: false,
      },
    };
  }

  if (text.length > TRANSLATION_MAX_TEXT_LENGTH) {
    return {
      ok: false,
      result: {
        translatedText: "",
        sourceLanguage,
        targetLanguage,
        success: false,
        error: `Text exceeds maximum length of ${TRANSLATION_MAX_TEXT_LENGTH} characters.`,
        usedFallback: false,
      },
    };
  }

  if (!isSupportedLanguage(targetLanguage)) {
    return {
      ok: false,
      result: {
        translatedText: "",
        sourceLanguage,
        targetLanguage,
        success: false,
        error: `Unsupported target language: ${targetLanguage}`,
        usedFallback: false,
      },
    };
  }

  return {
    ok: true,
    request: {
      text,
      targetLanguage,
      sourceLanguage,
    },
  };
}
