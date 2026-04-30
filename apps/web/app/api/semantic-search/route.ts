/**
 * Semantic Search API Route — Gemini Embedding-Powered FAQ Search
 *
 * Provides semantic search over Indian election FAQs using Gemini Embeddings.
 * Falls back to keyword-based matching when embeddings are unavailable.
 *
 * @route POST /api/semantic-search
 */

import { NextResponse } from "next/server";

import { semanticSearch } from "@/lib/google-services/semantic-search-engine";
import { assertAllowedOrigin } from "@/lib/security/request-origin";
import { buildApiResponseHeaders } from "@/lib/security/response-headers";

const MAX_QUERY_LENGTH = 500;

export async function POST(request: Request) {
  try {
    assertAllowedOrigin(request);

    const body = (await request.json()) as {
      query?: string;
      maxResults?: number;
    };

    if (!body.query?.trim()) {
      return NextResponse.json(
        { error: "Search query is required." },
        { status: 400, headers: buildApiResponseHeaders(request) },
      );
    }

    if (body.query.length > MAX_QUERY_LENGTH) {
      return NextResponse.json(
        { error: `Query exceeds maximum length of ${MAX_QUERY_LENGTH} characters.` },
        { status: 400, headers: buildApiResponseHeaders(request) },
      );
    }

    const searchResult = await semanticSearch(body.query, {
      maxResults: body.maxResults ?? 5,
    });

    return NextResponse.json(
      {
        query: body.query,
        results: searchResult.results.map((r) => ({
          id: r.faq.id,
          question: r.faq.question,
          answer: r.faq.answer,
          category: r.faq.category,
          score: Math.round(r.score * 1000) / 1000,
        })),
        method: searchResult.method,
        model: searchResult.model,
        provider: "gemini_embedding",
      },
      { headers: buildApiResponseHeaders(request) },
    );
  } catch (error) {
    console.error("[SemanticSearchRoute] Error:", error);
    return NextResponse.json(
      { error: "Semantic search request failed." },
      { status: 500, headers: buildApiResponseHeaders(request) },
    );
  }
}
