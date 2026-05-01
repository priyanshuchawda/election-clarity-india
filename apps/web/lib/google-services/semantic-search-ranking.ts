import type { FAQEntry, SemanticSearchResult } from "./semantic-search-types";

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

export function rankSemanticFaqs({
  faqs,
  minScore,
  maxResults,
  queryEmbedding,
}: {
  faqs: FAQEntry[];
  minScore: number;
  maxResults: number;
  queryEmbedding: number[];
}): SemanticSearchResult[] {
  return faqs
    .filter((faq) => faq.embedding !== undefined)
    .map((faq) => ({
      faq,
      score: cosineSimilarity(queryEmbedding, faq.embedding!),
    }))
    .filter((r) => r.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}
