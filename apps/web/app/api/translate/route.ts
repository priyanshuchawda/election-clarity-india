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

import { NextResponse } from "next/server";

import {
  translateText,
  getSupportedLanguages,
  isSupportedLanguage,
  type SupportedLanguageCode,
} from "@/lib/google-services/translation-service";
import { assertAllowedOrigin } from "@/lib/security/request-origin";
import { buildApiResponseHeaders } from "@/lib/security/response-headers";

const MAX_TEXT_LENGTH = 5000;

export async function POST(request: Request) {
  try {
    assertAllowedOrigin(request);

    const body = (await request.json()) as {
      text?: string;
      targetLanguage?: string;
      sourceLanguage?: string;
    };

    if (!body.text?.trim()) {
      return NextResponse.json(
        { error: "Text is required for translation." },
        { status: 400, headers: buildApiResponseHeaders(request) },
      );
    }

    if (body.text.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        { error: `Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters.` },
        { status: 400, headers: buildApiResponseHeaders(request) },
      );
    }

    if (!body.targetLanguage || !isSupportedLanguage(body.targetLanguage)) {
      return NextResponse.json(
        {
          error: `Unsupported or missing target language. Supported: ${getSupportedLanguages()
            .map((l) => l.code)
            .join(", ")}`,
        },
        { status: 400, headers: buildApiResponseHeaders(request) },
      );
    }

    const result = await translateText({
      text: body.text,
      targetLanguage: body.targetLanguage as SupportedLanguageCode,
      sourceLanguage: (body.sourceLanguage as SupportedLanguageCode) ?? "en",
    });

    return NextResponse.json(result, {
      headers: buildApiResponseHeaders(request),
    });
  } catch (error) {
    console.error("[TranslateRoute] Error:", error);
    return NextResponse.json(
      { error: "Translation request failed." },
      { status: 500, headers: buildApiResponseHeaders(request) },
    );
  }
}

export async function GET(request: Request) {
  try {
    assertAllowedOrigin(request);

    return NextResponse.json(
      {
        languages: getSupportedLanguages(),
        provider: "google_cloud_translation_v2",
      },
      { headers: buildApiResponseHeaders(request) },
    );
  } catch (error) {
    console.error("[TranslateRoute] Error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve supported languages." },
      { status: 500, headers: buildApiResponseHeaders(request) },
    );
  }
}
