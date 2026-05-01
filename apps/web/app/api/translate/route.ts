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
  AssistantRouteError,
  assertPublicApiRateLimit,
  readBoundedJsonBody,
  sanitizeAssistantError,
} from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import {
  translateText,
  getSupportedLanguages,
  isSupportedLanguage,
  type SupportedLanguageCode,
} from "@/lib/google-services/translation-service";
import { logSecurityFailure } from "@/lib/security/audit";
import { assertValidAppCheckToken } from "@/lib/security/app-check";
import { assertAllowedOrigin } from "@/lib/security/request-origin";
import { buildApiPreflightHeaders, buildApiResponseHeaders } from "@/lib/security/response-headers";

const MAX_TEXT_LENGTH = 3000;

function createRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `req-${crypto.randomUUID()}`;
  }

  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function withRequestIdHeader(headers: HeadersInit | undefined, requestId: string) {
  const nextHeaders = new Headers(headers);
  nextHeaders.set("x-request-id", requestId);

  return nextHeaders;
}

function buildErrorResponse(request: Request, error: unknown, requestId: string) {
  const publicError = sanitizeAssistantError(error);

  logSecurityFailure(request, error, requestId);

  return NextResponse.json(
    {
      code: publicError.code,
      error: publicError.message,
      requestId,
    },
    {
      status: publicError.statusCode,
      headers: buildApiResponseHeaders(
        request,
        withRequestIdHeader(publicError.headers, requestId),
      ),
    },
  );
}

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

export async function POST(request: Request) {
  const requestId = createRequestId();

  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);
    await assertValidAppCheckToken(request);
    const rateLimitHeaders = await assertPublicApiRateLimit(request);

    const body = (await readBoundedJsonBody(request)) as Record<string, unknown>;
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

    return NextResponse.json(result, {
      headers: buildApiResponseHeaders(request, withRequestIdHeader(rateLimitHeaders, requestId)),
    });
  } catch (error) {
    return buildErrorResponse(request, error, requestId);
  }
}

export async function GET(request: Request) {
  const requestId = createRequestId();

  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);

    return NextResponse.json(
      {
        languages: getSupportedLanguages(),
        provider: "google_cloud_translation_v2",
      },
      { headers: buildApiResponseHeaders(request, withRequestIdHeader(undefined, requestId)) },
    );
  } catch (error) {
    return buildErrorResponse(request, error, requestId);
  }
}

export async function OPTIONS(request: Request) {
  const requestId = createRequestId();

  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);

    return new NextResponse(null, {
      status: 204,
      headers: withRequestIdHeader(buildApiPreflightHeaders(request), requestId),
    });
  } catch (error) {
    return buildErrorResponse(request, error, requestId);
  }
}
