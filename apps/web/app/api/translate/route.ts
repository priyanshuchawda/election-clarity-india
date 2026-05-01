/**
 * Google Cloud Translation API Route
 *
 * Server-side translation endpoint for Indian election content.
 * Translates text into 12+ Indian languages using Google Cloud Translation API v2.
 * API key is kept server-side — never exposed to the client.
 *
 * @route POST /api/translate
 * @route GET  /api/translate/languages
 */

import { AssistantRouteError, readBoundedJsonBody } from "@/lib/assistant/request-guards";
import { withPublicApiRoute, withPublicOptionsRoute } from "@/lib/api/public-route";
import {
  translateText,
  getSupportedLanguages,
  isSupportedLanguage,
  type SupportedLanguageCode,
} from "@/lib/google-services/translation-service";

const MAX_TEXT_LENGTH = 3000;

function asString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function createInvalidTranslateRequest(message: string, headers?: Record<string, string>) {
  return new AssistantRouteError(400, "invalid_request", message, headers);
}

async function translateTextSafely(input: Parameters<typeof translateText>[0]) {
  const { error: _providerError, ...result } = await translateText(input);

  return result;
}

export const POST = withPublicApiRoute({
  requireAppCheck: true,
  rateLimit: "public",
  parseBody: async (request) => (await readBoundedJsonBody(request)) as Record<string, unknown>,
  handler: async ({ body, rateLimitHeaders }) => {
    const text = asString(body.text);
    const targetLanguage = asString(body.targetLanguage);
    const sourceLanguage = asString(body.sourceLanguage) || "en";

    if (!text.trim()) {
      throw createInvalidTranslateRequest("Text is required for translation.", rateLimitHeaders);
    }

    if (text.length > MAX_TEXT_LENGTH) {
      throw createInvalidTranslateRequest(
        `Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters.`,
        rateLimitHeaders,
      );
    }

    if (!targetLanguage || !isSupportedLanguage(targetLanguage)) {
      throw createInvalidTranslateRequest(
        `Unsupported or missing target language. Supported: ${getSupportedLanguages()
          .map((l) => l.code)
          .join(", ")}`,
        rateLimitHeaders,
      );
    }

    if (!isSupportedLanguage(sourceLanguage)) {
      throw createInvalidTranslateRequest("Unsupported source language.", rateLimitHeaders);
    }

    const result = await translateTextSafely({
      text,
      targetLanguage: targetLanguage as SupportedLanguageCode,
      sourceLanguage: sourceLanguage as SupportedLanguageCode,
    });

    return { body: result, headers: rateLimitHeaders };
  },
});

export const GET = withPublicApiRoute({
  handler: async () => ({
    body: {
      languages: getSupportedLanguages(),
      provider: "google_cloud_translation_v2",
    },
  }),
});

export const OPTIONS = withPublicOptionsRoute();
