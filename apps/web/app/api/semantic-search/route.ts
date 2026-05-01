/**
 * Semantic Search API Route — Gemini Embedding-Powered FAQ Search
 *
 * Provides semantic search over Indian election FAQs using Gemini Embeddings.
 * Falls back to keyword-based matching when embeddings are unavailable.
 *
 * @route POST /api/semantic-search
 */

import { AssistantRouteError, readBoundedJsonBody } from "@/lib/assistant/request-guards";
import { withPublicApiRoute, withPublicOptionsRoute } from "@/lib/api/public-route";
import { semanticSearch } from "@/lib/google-services/semantic-search-engine";

const MAX_QUERY_LENGTH = 500;
const DEFAULT_MAX_RESULTS = 5;
const MAX_RESULTS_LIMIT = 10;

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

export const POST = withPublicApiRoute({
  requireAppCheck: true,
  rateLimit: "public",
  parseBody: async (request) => (await readBoundedJsonBody(request)) as Record<string, unknown>,
  handler: async ({ body, rateLimitHeaders }) => {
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

    return {
      body: {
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
      headers: rateLimitHeaders,
    };
  },
});

export const OPTIONS = withPublicOptionsRoute();
