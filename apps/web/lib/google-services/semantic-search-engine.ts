/**
 * Semantic Search Engine — public orchestration layer.
 *
 * Gemini embedding calls, FAQ corpus cache/warmup, official-source matching,
 * and ranking utilities live in focused sibling modules. This file preserves
 * the historic import path and response shape.
 */

import { formatProviderErrorForLog } from "@shared/provider-error-redaction";

import {
  getFaqsWithCachedEmbeddings,
  resetSemanticSearchEmbeddingCacheForTests,
  warmSemanticSearchEmbeddingCache,
} from "./semantic-search-cache";
import { ELECTION_FAQ_ENTRIES } from "./semantic-search-corpus";
import { EMBEDDING_MODEL, generateEmbedding } from "./semantic-search-embedding-client";
import { cachedOfficialSourceSearch } from "./semantic-search-official-sources";
import { keywordFallbackSearch, rankSemanticFaqs } from "./semantic-search-ranking";
import type {
  FAQEntry,
  SemanticMatchSource,
  SemanticSearchConfig,
  SemanticSearchResult,
} from "./semantic-search-types";

export { resetSemanticSearchEmbeddingCacheForTests, warmSemanticSearchEmbeddingCache };
export { ELECTION_FAQ_ENTRIES } from "./semantic-search-corpus";
export { EMBEDDING_MODEL, generateEmbedding } from "./semantic-search-embedding-client";
export { cachedOfficialSourceSearch } from "./semantic-search-official-sources";
export { cosineSimilarity, keywordFallbackSearch } from "./semantic-search-ranking";
export type {
  FAQEntry,
  SemanticMatchSource,
  SemanticSearchConfig,
  SemanticSearchResult,
} from "./semantic-search-types";

function keywordSearchResponse(query: string, maxResults: number) {
  return {
    results: keywordFallbackSearch(query, ELECTION_FAQ_ENTRIES, maxResults),
    method: "keyword" as const,
    matchSource: "keyword_fallback" as const,
  };
}

/**
 * Perform semantic search over election FAQs using Gemini Embeddings.
 *
 * Computes an embedding for the user query and compares against cached FAQ
 * corpus embeddings using cosine similarity. Call
 * warmSemanticSearchEmbeddingCache during startup or a scheduled warmup to
 * avoid corpus embedding work on the first user query. Falls back to keyword
 * search when the Embedding API is unavailable.
 *
 * @param query - The user's search query.
 * @param config - Optional search configuration.
 * @returns Array of SemanticSearchResult sorted by relevance.
 */
export async function semanticSearch(
  query: string,
  config?: SemanticSearchConfig,
): Promise<{
  results: SemanticSearchResult[];
  method: "semantic" | "keyword" | "cached";
  matchSource: SemanticMatchSource;
  model?: string;
}> {
  const minScore = config?.minScore ?? 0.3;
  const maxResults = config?.maxResults ?? 5;
  const apiKey = config?.apiKey ?? process.env.GEMINI_API_KEY ?? "";
  const embeddingGenerator = config?.embeddingGenerator ?? generateEmbedding;
  const cachedOfficialResults = cachedOfficialSourceSearch(query, maxResults);

  if (cachedOfficialResults.length > 0) {
    return {
      results: cachedOfficialResults,
      method: "cached",
      matchSource: "cached_official_source",
    };
  }

  if (!apiKey) {
    return keywordSearchResponse(query, maxResults);
  }

  try {
    const queryEmbedding = await embeddingGenerator(query, apiKey);
    if (!queryEmbedding) {
      return keywordSearchResponse(query, maxResults);
    }

    const faqsWithEmbeddings = await getFaqsWithCachedEmbeddings({
      apiKey,
      embeddingGenerator,
      cacheKeyOverride: config?.embeddingCacheKey,
    });
    const embeddedFaqs = faqsWithEmbeddings.filter(
      (faq): faq is FAQEntry & { embedding: number[] } => Array.isArray(faq.embedding),
    );

    if (embeddedFaqs.length === 0) {
      return keywordSearchResponse(query, maxResults);
    }

    return {
      results: rankSemanticFaqs({
        faqs: embeddedFaqs,
        minScore,
        maxResults,
        queryEmbedding,
      }),
      method: "semantic",
      matchSource: "gemini_embeddings",
      model: EMBEDDING_MODEL,
    };
  } catch (error) {
    console.error(
      "[SemanticSearch] Search failed, falling back to keywords:",
      formatProviderErrorForLog(error, {
        provider: "gemini_embeddings",
        operation: "semanticSearch",
      }),
    );
    return keywordSearchResponse(query, maxResults);
  }
}
