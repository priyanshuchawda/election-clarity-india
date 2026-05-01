/**
 * Semantic Search Engine — Gemini Embedding-Based FAQ Search
 *
 * Implements semantic search for Indian election FAQs using the
 * Gemini Embedding API (gemini-embedding-001). Computes cosine similarity
 * between user queries and pre-embedded election FAQ content to find
 * the most relevant answers.
 *
 * Falls back to keyword-based matching when the Embedding API is unavailable.
 *
 * @module google-services/semantic-search-engine
 * @see https://ai.google.dev/gemini-api/docs/embeddings — Gemini Embeddings documentation
 */

import { GoogleGenAI } from "@google/genai";
import { formatProviderErrorForLog } from "@shared/provider-error-redaction";

import { getOfficialElectionDataset } from "@/lib/election/source-service";
import type { OfficialResource } from "@/lib/election/types";

/** A single FAQ entry with pre-computed embedding. */
export interface FAQEntry {
  /** Unique identifier for the FAQ. */
  id: string;
  /** The FAQ question text. */
  question: string;
  /** The answer/content text. */
  answer: string;
  /** Category for grouping. */
  category: string;
  /** Official source URL when the match came from the cached official registry. */
  sourceUrl?: string;
  /** Official source label when the match came from the cached official registry. */
  sourceLabel?: string;
  /** Pre-computed embedding vector (populated at init time). */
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

/** Configuration for the semantic search engine. */
export interface SemanticSearchConfig {
  /** Minimum similarity threshold to include in results (0-1). */
  minScore?: number;
  /** Maximum number of results to return. */
  maxResults?: number;
  /** Gemini API key override. */
  apiKey?: string;
  /** Test seam for embedding generation. Production uses Gemini. */
  embeddingGenerator?: typeof generateEmbedding;
  /** Optional cache key override for tests or isolated tenants. */
  embeddingCacheKey?: string;
}

/** The embedding model used for semantic search. */
const EMBEDDING_MODEL = "gemini-embedding-001";

/** Default embedding dimension for compact storage. */
const EMBEDDING_DIMENSIONS = 768;

/**
 * Indian election FAQ knowledge base.
 * Covers the most common voter education topics.
 */
export const ELECTION_FAQ_ENTRIES: FAQEntry[] = [
  {
    id: "eligibility-age",
    question: "What is the minimum age to vote in India?",
    answer:
      "You must be 18 years or older on the qualifying date (1st January of the year of revision of the electoral roll) to be eligible to vote in Indian elections.",
    category: "eligibility",
  },
  {
    id: "registration-online",
    question: "How do I register to vote online in India?",
    answer:
      "Visit the National Voter Service Portal (nvsp.in) and fill out Form 6 online. You need your Aadhaar number, address proof, and passport-sized photograph. You can also use the Voter Helpline App.",
    category: "registration",
  },
  {
    id: "voter-id-card",
    question: "What is an EPIC card and how do I get one?",
    answer:
      "EPIC (Electoral Photo Identity Card) is your Voter ID card issued after successful voter registration. It is your primary identification at the polling booth. You can also use 12 other approved ID proofs.",
    category: "registration",
  },
  {
    id: "polling-booth-find",
    question: "How do I find my polling booth location?",
    answer:
      "Use the Voter Helpline App, the NVSP portal, or visit https://electoralsearch.eci.gov.in/ to find your assigned polling booth based on your registered address.",
    category: "polling",
  },
  {
    id: "evm-vvpat",
    question: "What are EVMs and VVPAT in Indian elections?",
    answer:
      "Electronic Voting Machines (EVMs) are used for casting votes. VVPAT (Voter Verifiable Paper Audit Trail) prints a slip showing your selected candidate for 7 seconds as verification. India uses M3 (third generation) EVMs.",
    category: "voting",
  },
  {
    id: "nota-option",
    question: "What is NOTA in Indian elections?",
    answer:
      "NOTA (None of the Above) is an option on every EVM since 2013. If you choose NOTA, your vote is counted but does not go to any candidate. Even if NOTA gets the most votes, it cannot cause a candidate to lose.",
    category: "voting",
  },
  {
    id: "election-types",
    question: "What types of elections are held in India?",
    answer:
      "India holds elections at multiple levels: Lok Sabha (national parliament), Rajya Sabha (upper house), State Legislative Assembly, Panchayat (village/rural), and Municipal Corporation (urban local body) elections.",
    category: "general",
  },
  {
    id: "postal-ballot",
    question: "Who can use postal ballot in India?",
    answer:
      "Service voters (armed forces, diplomats), election duty personnel, voters above 80 years, PwD voters, and COVID-affected persons can vote by postal ballot using Form 12.",
    category: "voting",
  },
  {
    id: "model-code-conduct",
    question: "What is the Model Code of Conduct?",
    answer:
      "The Model Code of Conduct is a set of guidelines issued by the ECI that comes into effect when elections are announced. It governs the behavior of political parties, candidates, and the government during the election period.",
    category: "process",
  },
  {
    id: "results-tracking",
    question: "How do I track election results in India?",
    answer:
      "Results are declared on counting day at https://results.eci.gov.in/, on Doordarshan, and major news channels. Results are declared constituency-by-constituency throughout the day.",
    category: "results",
  },
  {
    id: "indelible-ink",
    question: "Why is indelible ink used during elections?",
    answer:
      "Indelible ink is applied to the left index finger after voting to prevent duplicate voting. It cannot be easily removed for 48-72 hours. This is a security measure used since India's first general election in 1952.",
    category: "polling",
  },
  {
    id: "complaint-filing",
    question: "How do I file an election complaint?",
    answer:
      "Use the cVIGIL app to report electoral malpractice (booth capturing, bribery, voter intimidation). You can also contact your District Election Officer or call the Voter Helpline at 1950.",
    category: "complaints",
  },
];

const faqEmbeddingCache = new Map<string, Promise<FAQEntry[]>>();
const officialSourceStopWords = new Set([
  "and",
  "can",
  "chief",
  "commission",
  "do",
  "election",
  "electoral",
  "for",
  "get",
  "go",
  "help",
  "how",
  "in",
  "office",
  "officer",
  "official",
  "source",
  "the",
  "to",
  "voter",
  "website",
  "where",
]);

function getFaqCorpusSignature(faqs: FAQEntry[]) {
  return faqs
    .map((faq) => [faq.id, faq.question, faq.answer, faq.category].join("\u001f"))
    .join("\u001e");
}

function getFaqEmbeddingCacheKey(apiKey: string, cacheKeyOverride?: string) {
  return `${cacheKeyOverride ?? apiKey}:${getFaqCorpusSignature(ELECTION_FAQ_ENTRIES)}`;
}

async function createFaqEmbeddingCacheEntry({
  apiKey,
  cacheKey,
  embeddingGenerator,
}: {
  apiKey: string;
  cacheKey: string;
  embeddingGenerator: typeof generateEmbedding;
}) {
  const faqsWithEmbeddings = await Promise.all(
    ELECTION_FAQ_ENTRIES.map(async (faq) => {
      if (faq.embedding) return faq;
      const embedding = await embeddingGenerator(`${faq.question} ${faq.answer}`, apiKey);
      return { ...faq, embedding: embedding ?? undefined };
    }),
  );

  if (!faqsWithEmbeddings.every((faq) => faq.embedding !== undefined)) {
    faqEmbeddingCache.delete(cacheKey);
  }

  return faqsWithEmbeddings;
}

async function getFaqsWithCachedEmbeddings({
  apiKey,
  embeddingGenerator,
  cacheKeyOverride,
}: {
  apiKey: string;
  embeddingGenerator: typeof generateEmbedding;
  cacheKeyOverride?: string;
}) {
  const cacheKey = getFaqEmbeddingCacheKey(apiKey, cacheKeyOverride);
  const cached = faqEmbeddingCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const pending = createFaqEmbeddingCacheEntry({
    apiKey,
    cacheKey,
    embeddingGenerator,
  }).catch((error) => {
    faqEmbeddingCache.delete(cacheKey);
    throw error;
  });

  faqEmbeddingCache.set(cacheKey, pending);
  return pending;
}

export function resetSemanticSearchEmbeddingCacheForTests() {
  faqEmbeddingCache.clear();
}

/**
 * Compute cosine similarity between two vectors.
 *
 * @param a - First vector.
 * @param b - Second vector.
 * @returns Cosine similarity score between -1 and 1.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Generate an embedding for text using the Gemini Embedding API.
 *
 * @param text - The text to embed.
 * @param apiKey - Gemini API key.
 * @returns The embedding vector or null on failure.
 */
export async function generateEmbedding(text: string, apiKey: string): Promise<number[] | null> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const result = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: text,
      config: {
        taskType: "QUESTION_ANSWERING",
        outputDimensionality: EMBEDDING_DIMENSIONS,
      },
    });

    const embedding = result.embeddings?.[0]?.values;
    return embedding ?? null;
  } catch (error) {
    console.error(
      "[SemanticSearch] Embedding generation failed:",
      formatProviderErrorForLog(error, {
        provider: "gemini_embeddings",
        operation: "embedContent",
      }),
    );
    return null;
  }
}

/**
 * Keyword-based fallback search when embeddings are unavailable.
 *
 * @param query - The search query.
 * @param faqs - The FAQ entries to search.
 * @param maxResults - Maximum results to return.
 * @returns Sorted search results based on keyword overlap.
 */
export function keywordFallbackSearch(
  query: string,
  faqs: FAQEntry[],
  maxResults: number = 5,
): SemanticSearchResult[] {
  const queryWords = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  return faqs
    .map((faq) => {
      const faqText = `${faq.question} ${faq.answer}`.toLowerCase();
      const matchCount = queryWords.filter((word) => faqText.includes(word)).length;
      const score = queryWords.length > 0 ? matchCount / queryWords.length : 0;
      return { faq, score };
    })
    .filter((r) => r.score > 0.2)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}

function normalizeOfficialSourceLookupText(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeOfficialSourceQuery(query: string) {
  return normalizeOfficialSourceLookupText(query)
    .split(" ")
    .filter((token) => token.length > 2 && !officialSourceStopWords.has(token));
}

function officialResourceToFaq(resource: OfficialResource): FAQEntry {
  return {
    id: `official-source-${resource.id}`,
    question: `Official source: ${resource.title}`,
    answer: `${resource.description} Official website: ${resource.url}`,
    category: "official_source",
    sourceUrl: resource.url,
    sourceLabel: resource.sourceLabel,
  };
}

export function cachedOfficialSourceSearch(
  query: string,
  maxResults: number = 5,
): SemanticSearchResult[] {
  const queryTokens = tokenizeOfficialSourceQuery(query);

  if (queryTokens.length === 0) {
    return [];
  }

  return getOfficialElectionDataset()
    .resources.map((resource) => {
      const searchable = normalizeOfficialSourceLookupText(
        [resource.id, resource.title, resource.sourceLabel, resource.url].join(" "),
      );
      const matchedTokens = queryTokens.filter((token) => searchable.includes(token));
      const score = matchedTokens.length / queryTokens.length;

      return {
        faq: officialResourceToFaq(resource),
        score,
      };
    })
    .filter((result) => result.score >= 0.6)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}

/**
 * Perform semantic search over election FAQs using Gemini Embeddings.
 *
 * Computes embeddings for the user query and compares against pre-embedded
 * FAQ content using cosine similarity. Falls back to keyword search when
 * the Embedding API is unavailable.
 *
 * @param query - The user's search query.
 * @param config - Optional search configuration.
 * @returns Array of SemanticSearchResult sorted by relevance.
 *
 * @example
 * ```typescript
 * const results = await semanticSearch("How do I vote for the first time?");
 * // returns [{faq: {id: "registration-online", ...}, score: 0.89}, ...]
 * ```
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
    return {
      results: keywordFallbackSearch(query, ELECTION_FAQ_ENTRIES, maxResults),
      method: "keyword",
      matchSource: "keyword_fallback",
    };
  }

  try {
    // Generate query embedding
    const queryEmbedding = await embeddingGenerator(query, apiKey);
    if (!queryEmbedding) {
      return {
        results: keywordFallbackSearch(query, ELECTION_FAQ_ENTRIES, maxResults),
        method: "keyword",
        matchSource: "keyword_fallback",
      };
    }

    const faqsWithEmbeddings = await getFaqsWithCachedEmbeddings({
      apiKey,
      embeddingGenerator,
      cacheKeyOverride: config?.embeddingCacheKey,
    });

    // Compute similarity scores
    const results = faqsWithEmbeddings
      .filter((faq) => faq.embedding !== undefined)
      .map((faq) => ({
        faq,
        score: cosineSimilarity(queryEmbedding, faq.embedding!),
      }))
      .filter((r) => r.score >= minScore)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxResults);

    return {
      results,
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
    return {
      results: keywordFallbackSearch(query, ELECTION_FAQ_ENTRIES, maxResults),
      method: "keyword",
      matchSource: "keyword_fallback",
    };
  }
}
