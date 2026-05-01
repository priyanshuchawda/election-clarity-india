import type { SemanticFaqEntry } from "@/lib/google-services/semantic-faq-schema";

/** A single FAQ entry with an optional cached embedding. */
export interface FAQEntry extends SemanticFaqEntry {
  /** Embedding vector populated by semantic search warmup or the first semantic query. */
  embedding?: number[];
}

/** Result of a semantic search operation. */
export interface SemanticSearchResult {
  /** The matched FAQ entry. */
  faq: FAQEntry;
  /** Cosine similarity score (0-1). */
  score: number;
}

export type SemanticMatchSource =
  | "gemini_embeddings"
  | "keyword_fallback"
  | "cached_official_source"
  | "google_search_grounding";

export type EmbeddingGenerator = (text: string, apiKey: string) => Promise<number[] | null>;

/** Configuration for the semantic search engine. */
export interface SemanticSearchConfig {
  /** Minimum similarity threshold to include in results (0-1). */
  minScore?: number;
  /** Maximum number of results to return. */
  maxResults?: number;
  /** Gemini API key override. */
  apiKey?: string;
  /** Test seam for embedding generation. Production uses Gemini. */
  embeddingGenerator?: EmbeddingGenerator;
  /** Optional cache key override for tests or isolated tenants. */
  embeddingCacheKey?: string;
}
