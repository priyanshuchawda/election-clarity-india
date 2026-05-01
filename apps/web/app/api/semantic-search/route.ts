/**
 * Semantic Search API Route — Gemini Embedding-Powered FAQ Search
 *
 * Provides semantic search over Indian election FAQs using Gemini Embeddings.
 * Falls back to keyword-based matching when embeddings are unavailable.
 *
 * @route POST /api/semantic-search
 */

import { NextResponse } from "next/server";

import {
  AssistantRouteError,
  assertPublicApiRateLimit,
  readBoundedJsonBody,
  sanitizeAssistantError,
} from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import { semanticSearch } from "@/lib/google-services/semantic-search-engine";
import { logSecurityFailure } from "@/lib/security/audit";
import { assertValidAppCheckToken } from "@/lib/security/app-check";
import { assertAllowedOrigin } from "@/lib/security/request-origin";
import { buildApiPreflightHeaders, buildApiResponseHeaders } from "@/lib/security/response-headers";

const MAX_QUERY_LENGTH = 500;
const DEFAULT_MAX_RESULTS = 5;
const MAX_RESULTS_LIMIT = 10;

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

function parseMaxResults(value: unknown, headers: Record<string, string>) {
  if (value === undefined) {
    return DEFAULT_MAX_RESULTS;
  }

  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > MAX_RESULTS_LIMIT
  ) {
    throw new AssistantRouteError(
      400,
      "invalid_request",
      `maxResults must be an integer from 1 to ${MAX_RESULTS_LIMIT}.`,
      headers,
    );
  }

  return value;
}

export async function POST(request: Request) {
  const requestId = createRequestId();

  try {
    getValidatedRuntimeEnvironment();
    assertAllowedOrigin(request);
    await assertValidAppCheckToken(request);
    const rateLimitHeaders = await assertPublicApiRateLimit(request);

    const body = (await readBoundedJsonBody(request)) as Record<string, unknown>;
    const query = asString(body.query);
    const maxResults = parseMaxResults(body.maxResults, rateLimitHeaders);

    if (!query.trim()) {
      throw new AssistantRouteError(
        400,
        "invalid_request",
        "Search query is required.",
        rateLimitHeaders,
      );
    }

    if (query.length > MAX_QUERY_LENGTH) {
      throw new AssistantRouteError(
        400,
        "invalid_request",
        `Query exceeds maximum length of ${MAX_QUERY_LENGTH} characters.`,
        rateLimitHeaders,
      );
    }

    const searchResult = await semanticSearch(query, {
      maxResults,
    });

    return NextResponse.json(
      {
        query,
        results: searchResult.results.map((r) => ({
          id: r.faq.id,
          question: r.faq.question,
          answer: r.faq.answer,
          category: r.faq.category,
          sourceUrl: r.faq.sourceUrl,
          sourceLabel: r.faq.sourceLabel,
          score: Math.round(r.score * 1000) / 1000,
        })),
        method: searchResult.method,
        model: searchResult.model ?? "keyword_fallback",
        matchSource: searchResult.matchSource,
        provider:
          searchResult.method === "semantic" ? "gemini_embedding" : "local_keyword_fallback",
        fallbackUsed: searchResult.method !== "semantic",
      },
      {
        headers: buildApiResponseHeaders(request, withRequestIdHeader(rateLimitHeaders, requestId)),
      },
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
