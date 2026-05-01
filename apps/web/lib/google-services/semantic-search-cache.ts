import { ELECTION_FAQ_ENTRIES, getFaqCorpusSignature } from "./semantic-search-corpus";
import { generateEmbedding } from "./semantic-search-embedding-client";
import type { EmbeddingGenerator, FAQEntry } from "./semantic-search-types";

const faqEmbeddingCache = new Map<string, Promise<FAQEntry[]>>();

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
  embeddingGenerator: EmbeddingGenerator;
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

export async function getFaqsWithCachedEmbeddings({
  apiKey,
  embeddingGenerator,
  cacheKeyOverride,
}: {
  apiKey: string;
  embeddingGenerator: EmbeddingGenerator;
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

export async function warmSemanticSearchEmbeddingCache(
  config: {
    apiKey?: string;
    embeddingGenerator?: EmbeddingGenerator;
    embeddingCacheKey?: string;
  } = {},
): Promise<{ warmed: boolean; faqCount: number }> {
  const apiKey = config.apiKey ?? process.env.GEMINI_API_KEY ?? "";

  if (!apiKey) {
    return {
      warmed: false,
      faqCount: ELECTION_FAQ_ENTRIES.length,
    };
  }

  const faqs = await getFaqsWithCachedEmbeddings({
    apiKey,
    embeddingGenerator: config.embeddingGenerator ?? generateEmbedding,
    cacheKeyOverride: config.embeddingCacheKey,
  });

  return {
    warmed: faqs.every((faq) => faq.embedding !== undefined),
    faqCount: faqs.length,
  };
}
