import { describe, it, expect, vi } from "vitest";

import { SEMANTIC_FAQ_ENTRIES } from "@/data/semantic-faqs";
import { semanticFaqEntrySchema } from "@/lib/google-services/semantic-faq-schema";
import {
  cosineSimilarity,
  keywordFallbackSearch,
  ELECTION_FAQ_ENTRIES,
  cachedOfficialSourceSearch,
  resetSemanticSearchEmbeddingCacheForTests,
  semanticSearch,
  warmSemanticSearchEmbeddingCache,
} from "../apps/web/lib/google-services/semantic-search-engine";

describe("Semantic Search Engine (Gemini Embedding)", () => {
  afterEach(() => {
    resetSemanticSearchEmbeddingCacheForTests();
  });

  describe("ELECTION_FAQ_ENTRIES", () => {
    it("loads FAQ entries from the validated data module", () => {
      expect(ELECTION_FAQ_ENTRIES).toHaveLength(SEMANTIC_FAQ_ENTRIES.length);
      for (const faq of SEMANTIC_FAQ_ENTRIES) {
        expect(() => semanticFaqEntrySchema.parse(faq)).not.toThrow();
      }
    });

    it("has at least 10 FAQ entries for comprehensive coverage", () => {
      expect(ELECTION_FAQ_ENTRIES.length).toBeGreaterThanOrEqual(10);
    });

    it("every FAQ has required fields", () => {
      ELECTION_FAQ_ENTRIES.forEach((faq) => {
        expect(faq.id).toBeTruthy();
        expect(faq.question).toBeTruthy();
        expect(faq.answer).toBeTruthy();
        expect(faq.category).toBeTruthy();
      });
    });

    it("covers key election topics", () => {
      const categories = new Set(ELECTION_FAQ_ENTRIES.map((f) => f.category));
      expect(categories.size).toBeGreaterThanOrEqual(4);
    });
  });

  describe("cosineSimilarity", () => {
    it("returns 1 for identical vectors", () => {
      const v = [1, 2, 3, 4, 5];
      expect(cosineSimilarity(v, v)).toBeCloseTo(1.0, 5);
    });

    it("returns 0 for orthogonal vectors", () => {
      expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0.0, 5);
    });

    it("returns 0 for different-length vectors", () => {
      expect(cosineSimilarity([1, 2, 3], [1, 2])).toBe(0);
    });

    it("returns 0 for zero vectors", () => {
      expect(cosineSimilarity([0, 0, 0], [1, 2, 3])).toBe(0);
    });

    it("computes correct similarity for known vectors", () => {
      const a = [1, 0, 1];
      const b = [0, 1, 1];
      // dot = 1, normA = sqrt(2), normB = sqrt(2)
      expect(cosineSimilarity(a, b)).toBeCloseTo(0.5, 3);
    });
  });

  describe("keywordFallbackSearch", () => {
    it("finds relevant FAQs for a registration query", () => {
      const results = keywordFallbackSearch("How do I register to vote?", ELECTION_FAQ_ENTRIES);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].score).toBeGreaterThan(0.2);
    });

    it("finds relevant FAQs for an EVM query", () => {
      const results = keywordFallbackSearch("What is an EVM machine?", ELECTION_FAQ_ENTRIES);
      expect(results.length).toBeGreaterThan(0);
    });

    it("respects maxResults parameter", () => {
      const results = keywordFallbackSearch("election vote India", ELECTION_FAQ_ENTRIES, 2);
      expect(results.length).toBeLessThanOrEqual(2);
    });

    it("returns empty for completely unrelated query", () => {
      const results = keywordFallbackSearch("quantum physics formula", ELECTION_FAQ_ENTRIES);
      expect(results.length).toBe(0);
    });
  });

  describe("semanticSearch embedding cache", () => {
    it("can warm FAQ embeddings before the first user semantic query", async () => {
      const embeddingGenerator = vi.fn(async (text: string) => [
        (text.length % 7) + 1,
        (text.length % 5) + 1,
        1,
      ]);

      const warmResult = await warmSemanticSearchEmbeddingCache({
        apiKey: "test-key",
        embeddingCacheKey: "warmup-cache",
        embeddingGenerator,
      });

      expect(warmResult).toEqual({
        warmed: true,
        faqCount: ELECTION_FAQ_ENTRIES.length,
      });
      expect(embeddingGenerator).toHaveBeenCalledTimes(ELECTION_FAQ_ENTRIES.length);

      await semanticSearch("register to vote", {
        apiKey: "test-key",
        embeddingCacheKey: "warmup-cache",
        embeddingGenerator,
        maxResults: 2,
        minScore: -1,
      });

      expect(embeddingGenerator).toHaveBeenCalledTimes(ELECTION_FAQ_ENTRIES.length + 1);
    });

    it("does not recompute unchanged FAQ embeddings across repeated semantic queries", async () => {
      const embeddingGenerator = vi.fn(async (text: string) => [
        (text.length % 7) + 1,
        (text.length % 5) + 1,
        1,
      ]);

      await semanticSearch("register to vote", {
        apiKey: "test-key",
        embeddingCacheKey: "test-corpus",
        embeddingGenerator,
        maxResults: 2,
        minScore: -1,
      });
      const callsAfterFirstQuery = embeddingGenerator.mock.calls.length;

      await semanticSearch("voter id card", {
        apiKey: "test-key",
        embeddingCacheKey: "test-corpus",
        embeddingGenerator,
        maxResults: 2,
        minScore: -1,
      });

      expect(callsAfterFirstQuery).toBe(1 + ELECTION_FAQ_ENTRIES.length);
      expect(embeddingGenerator).toHaveBeenCalledTimes(callsAfterFirstQuery + 1);
    });

    it("keeps keyword fallback when no Gemini API key is configured", async () => {
      const embeddingGenerator = vi.fn(async () => [1, 1, 1]);

      const result = await semanticSearch("register to vote", {
        embeddingGenerator,
        maxResults: 2,
      });

      expect(result.method).toBe("keyword");
      expect(result.results.length).toBeGreaterThan(0);
      expect(embeddingGenerator).not.toHaveBeenCalled();
    });

    it("does not warm embeddings when no Gemini API key is configured", async () => {
      const embeddingGenerator = vi.fn(async () => [1, 1, 1]);

      await expect(
        warmSemanticSearchEmbeddingCache({
          apiKey: "",
          embeddingGenerator,
        }),
      ).resolves.toEqual({
        warmed: false,
        faqCount: ELECTION_FAQ_ENTRIES.length,
      });
      expect(embeddingGenerator).not.toHaveBeenCalled();
    });

    it("returns Gemini embeddings source attribution when embeddings are available", async () => {
      const embeddingGenerator = vi.fn(async (text: string) =>
        text.includes("register") ? [1, 0, 0] : [0.95, 0.05, 0],
      );

      const result = await semanticSearch("register to vote", {
        apiKey: "test-key",
        embeddingCacheKey: "available-embeddings",
        embeddingGenerator,
        maxResults: 2,
        minScore: -1,
      });

      expect(result.method).toBe("semantic");
      expect(result.matchSource).toBe("gemini_embeddings");
      expect(result.model).toBe("gemini-embedding-001");
      expect(result.results.length).toBeGreaterThan(0);
    });

    it("falls back to keyword ranking when the query embedding is unavailable", async () => {
      const embeddingGenerator = vi.fn(async () => null);

      const result = await semanticSearch("register to vote", {
        apiKey: "test-key",
        embeddingCacheKey: "query-failure",
        embeddingGenerator,
        maxResults: 2,
      });

      expect(result.method).toBe("keyword");
      expect(result.matchSource).toBe("keyword_fallback");
      expect(result.results.length).toBeGreaterThan(0);
      expect(result.results[0].score).toBeGreaterThan(0.2);
      expect(embeddingGenerator).toHaveBeenCalledTimes(1);
    });

    it("falls back to keyword ranking when FAQ corpus embeddings are unavailable", async () => {
      const embeddingGenerator = vi.fn(async (text: string) =>
        text === "register to vote" ? [1, 0, 0] : null,
      );

      const result = await semanticSearch("register to vote", {
        apiKey: "test-key",
        embeddingCacheKey: "corpus-failure",
        embeddingGenerator,
        maxResults: 2,
      });

      expect(result.method).toBe("keyword");
      expect(result.matchSource).toBe("keyword_fallback");
      expect(result.results.length).toBeGreaterThan(0);
      expect(result.results[0].faq.question.toLowerCase()).toContain("register");
      expect(embeddingGenerator).toHaveBeenCalledTimes(1 + ELECTION_FAQ_ENTRIES.length);
    });

    it("returns cached official source attribution when official source data matches", async () => {
      const directResults = cachedOfficialSourceSearch("Where do I get cVIGIL official source?", 2);
      const semanticResult = await semanticSearch(
        "Where is the Maharashtra CEO official website?",
        {
          apiKey: "test-key",
          embeddingGenerator: vi.fn(async () => [1, 0, 0]),
          maxResults: 2,
        },
      );

      expect(directResults[0].faq.category).toBe("official_source");
      expect(semanticResult.method).toBe("cached");
      expect(semanticResult.matchSource).toBe("cached_official_source");
      expect(semanticResult.results[0].faq.sourceUrl).toBe(
        "https://ceoelection.maharashtra.gov.in/",
      );
    });
  });
});
