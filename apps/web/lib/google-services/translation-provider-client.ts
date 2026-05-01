import type { ValidTranslationRequest } from "@/lib/google-services/translation-validation";
import { fetchWithTimeout } from "@/lib/security/request-utils";

const TRANSLATION_FETCH_TIMEOUT_MS = 8_000;

/**
 * Resolve the Google Cloud Translation API key from environment.
 *
 * @returns The API key or null if not configured.
 */
export function resolveTranslationApiKey(): string | null {
  const key = process.env.GOOGLE_TRANSLATION_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

export async function requestGoogleTranslation({
  request,
  apiKey,
  fetchImpl,
  timeoutMs,
}: {
  request: ValidTranslationRequest;
  apiKey: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}) {
  return fetchWithTimeout(
    fetchImpl ?? fetch,
    `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: request.text,
        source: request.sourceLanguage,
        target: request.targetLanguage,
        format: "text",
      }),
    },
    timeoutMs ?? TRANSLATION_FETCH_TIMEOUT_MS,
  );
}
