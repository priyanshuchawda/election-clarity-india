export type ParsedTranslationResponse =
  | {
      ok: true;
      translatedText: string;
      detectedSourceLanguage?: string;
    }
  | {
      ok: false;
      error: string;
    };

export async function parseTranslationResponse(
  response: Response,
): Promise<ParsedTranslationResponse> {
  const data = (await response.json()) as {
    data?: {
      translations?: Array<{
        translatedText?: string;
        detectedSourceLanguage?: string;
      }>;
    };
  };

  const translation = data.data?.translations?.[0];
  if (!translation?.translatedText) {
    return {
      ok: false,
      error: "Translation API returned empty result.",
    };
  }

  return {
    ok: true,
    translatedText: translation.translatedText,
    detectedSourceLanguage: translation.detectedSourceLanguage,
  };
}
