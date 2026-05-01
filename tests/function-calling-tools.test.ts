import { describe, it, expect, vi } from "vitest";

import {
  ASSISTANT_FUNCTION_DECLARATIONS,
  ASSISTANT_FUNCTION_TOOLSET,
  executeFunctionCall,
} from "../apps/web/lib/google-services/function-calling-tools";
import { searchFaq } from "../apps/web/lib/google-services/function-calling-executors";
import { ASSISTANT_FUNCTION_DECLARATIONS as DECLARATIONS_MODULE_EXPORT } from "../apps/web/lib/google-services/tool-declarations";
import { executeFunctionCall as executorBoundaryExport } from "../apps/web/lib/google-services/tool-executor";
import { sanitizeToolData } from "../apps/web/lib/google-services/tool-sanitizer";
import { resetSemanticSearchEmbeddingCacheForTests } from "../apps/web/lib/google-services/semantic-search-engine";

describe("Gemini Function Calling Tools", () => {
  const envSnapshot = {
    geminiApiKey: process.env.GEMINI_API_KEY,
  };

  afterEach(() => {
    process.env.GEMINI_API_KEY = envSnapshot.geminiApiKey;
    resetSemanticSearchEmbeddingCacheForTests();
  });

  describe("ASSISTANT_FUNCTION_DECLARATIONS", () => {
    it("keeps focused declaration and executor modules aligned with the public barrel", () => {
      expect(DECLARATIONS_MODULE_EXPORT).toBe(ASSISTANT_FUNCTION_DECLARATIONS);
      expect(executorBoundaryExport).toBe(executeFunctionCall);
    });

    it("declares exactly 5 tools", () => {
      expect(ASSISTANT_FUNCTION_DECLARATIONS).toHaveLength(5);
    });

    it("includes required tools: translate, official booth lookup, eligibility, timeline, FAQ", () => {
      const toolNames = ASSISTANT_FUNCTION_DECLARATIONS.map((t) => t.name);
      expect(toolNames).toContain("translate_text");
      expect(toolNames).toContain("find_polling_booth");
      expect(toolNames).toContain("check_voter_eligibility");
      expect(toolNames).toContain("get_election_timeline");
      expect(toolNames).toContain("search_election_faq");
    });

    it("every tool has a name, description, and parameters", () => {
      ASSISTANT_FUNCTION_DECLARATIONS.forEach((tool) => {
        expect(tool.name).toBeTruthy();
        expect(tool.description).toBeTruthy();
        expect(tool.parameters).toBeDefined();
      });
    });

    it("translate_text requires text and targetLanguage", () => {
      const translateTool = ASSISTANT_FUNCTION_DECLARATIONS.find(
        (t) => t.name === "translate_text",
      );
      expect(translateTool?.parameters?.required).toContain("text");
      expect(translateTool?.parameters?.required).toContain("targetLanguage");
    });
  });

  describe("executeFunctionCall", () => {
    it("returns error for unknown tool", async () => {
      const result = await executeFunctionCall("unknown_tool", {});
      expect(result.success).toBe(false);
      expect(result.error).toBe("Unknown assistant tool requested.");
    });

    it.each([
      ["translate_text", { text: "hello", targetLanguage: "xx" }],
      ["find_polling_booth", { searchType: "nearest_unverified_booth" }],
      ["check_voter_eligibility", { age: "18" }],
      ["get_election_timeline", { electionType: "complete_national_feed" }],
      ["search_election_faq", { query: "", maxResults: 99 }],
    ])("rejects invalid arguments for %s", async (toolName, args) => {
      const result = await executeFunctionCall(toolName, args);

      expect(result).toEqual({
        toolName,
        success: false,
        data: null,
        error: "Invalid assistant tool arguments.",
      });
    });

    it("exports a runtime toolset backed by the same declarations and allowlisted executor", async () => {
      expect(ASSISTANT_FUNCTION_TOOLSET.declarations).toBe(ASSISTANT_FUNCTION_DECLARATIONS);

      const result = await ASSISTANT_FUNCTION_TOOLSET.execute("check_voter_eligibility", {
        age: 20,
        isCitizen: true,
        hasResidencyProof: true,
      });

      expect(result.success).toBe(true);
      expect(result.toolName).toBe("check_voter_eligibility");
    });

    it("executes check_voter_eligibility for eligible voter", async () => {
      const result = await executeFunctionCall("check_voter_eligibility", {
        age: 25,
        isCitizen: true,
        hasResidencyProof: true,
      });
      expect(result.success).toBe(true);
      expect(result.toolName).toBe("check_voter_eligibility");
      const data = result.data as { eligible: boolean };
      expect(data.eligible).toBe(true);
    });

    it("executes check_voter_eligibility for ineligible voter (underage)", async () => {
      const result = await executeFunctionCall("check_voter_eligibility", {
        age: 16,
        isCitizen: true,
      });
      expect(result.success).toBe(true);
      const data = result.data as { eligible: boolean; reasons: string[] };
      expect(data.eligible).toBe(false);
      expect(data.reasons.some((r: string) => r.includes("18"))).toBe(true);
    });

    it("does not guarantee eligibility when required boolean criteria are false", async () => {
      const result = await executeFunctionCall("check_voter_eligibility", {
        age: 25,
        isCitizen: false,
        hasResidencyProof: false,
      });

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({
        eligible: false,
        reasons: expect.arrayContaining([
          "Indian citizenship is required.",
          "Proof of ordinary residence in the constituency is required.",
        ]),
      });
    });

    it("executes get_election_timeline", async () => {
      const result = await executeFunctionCall("get_election_timeline", {
        electionType: "lok_sabha",
      });
      expect(result.success).toBe(true);
      const data = result.data as {
        status: string;
        freshnessStatus: string;
        records: Array<{
          phase: string;
          source: {
            url: string;
            freshnessStatus: string;
          };
        }>;
      };
      expect(data.status).toBe("matched");
      expect(data.freshnessStatus).toBe("verified");
      expect(data.records.length).toBeGreaterThan(0);
      expect(data.records.map((record) => record.phase)).toEqual(
        expect.arrayContaining(["Phase 1 polling", "Counting of votes"]),
      );
      expect(data.records[0]?.source.url).toMatch(/^https:\/\/elections24\.eci\.gov\.in/);
      expect(data.records[0]?.source.freshnessStatus).toBe("verified");
    });

    it("returns no-data timeline state without inventing local dates", async () => {
      const result = await executeFunctionCall("get_election_timeline", {
        electionType: "lok_sabha",
        state: "Goa",
      });

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({
        status: "no_data",
        jurisdiction: "Goa",
        freshnessStatus: "unavailable",
        limitation: expect.stringContaining("No matching local official timeline is loaded"),
      });
    });

    it("executes find_polling_booth as official lookup guidance without booth discovery", async () => {
      const result = await executeFunctionCall("find_polling_booth", {
        location: "Connaught Place, New Delhi",
        searchType: "official_booth_lookup",
      });
      expect(result.success).toBe(true);
      const data = result.data as {
        status: string;
        requestedSearchType: string;
        limitation: string;
        officialTools: Array<{ url: string }>;
        mapsSearchUrl?: string;
        mapsNavigationPolicy: { canAssignPollingBooth: boolean };
      };
      expect(data.status).toBe("official_lookup_required");
      expect(data.requestedSearchType).toBe("official_booth_lookup");
      expect(data.limitation).toContain("cannot determine, assign, or verify");
      expect(data.officialTools.length).toBeGreaterThan(0);
      expect(data.officialTools.map((tool) => tool.url)).toEqual(
        expect.arrayContaining([
          "https://voters.eci.gov.in/",
          "https://electoralsearch.eci.gov.in/",
        ]),
      );
      expect(data.mapsNavigationPolicy.canAssignPollingBooth).toBe(false);
      expect(data.mapsSearchUrl).toBeUndefined();
    });

    it("redacts sensitive tool output fields before returning data to Gemini", () => {
      expect(
        sanitizeToolData({
          nested: {
            apiKey: "secret-api-key",
            authorization: "Bearer token",
            safe: "public",
          },
        }),
      ).toEqual({
        nested: {
          apiKey: "[redacted]",
          authorization: "[redacted]",
          safe: "public",
        },
      });
    });

    it("executes search_election_faq through the FAQ executor with retrieval metadata", async () => {
      process.env.GEMINI_API_KEY = "";

      const result = await executeFunctionCall("search_election_faq", {
        query: "How do I register to vote?",
        maxResults: 2,
      });

      expect(result.success).toBe(true);
      expect(result.toolName).toBe("search_election_faq");
      expect(result.data).toMatchObject({
        method: "keyword",
        model: "keyword_fallback",
        provider: "local_keyword_fallback",
        source: "semanticSearch",
        fallbackUsed: true,
      });
    });
  });

  describe("searchFaq executor", () => {
    it("uses semanticSearch with Gemini Embeddings when an embedding provider is configured", async () => {
      const embeddingGenerator = vi.fn(async (text: string) =>
        text === "assigned polling booth" || text.startsWith("How do I find my polling booth")
          ? [1, 0, 0]
          : [0, 1, 0],
      );

      const result = await searchFaq("assigned polling booth", 3, {
        apiKey: "test-gemini-key",
        embeddingCacheKey: "function-tool-semantic-test",
        embeddingGenerator,
        minScore: 0.9,
      });

      expect(result).toMatchObject({
        method: "semantic",
        model: "gemini-embedding-001",
        provider: "gemini_embedding",
        source: "semanticSearch",
        fallbackUsed: false,
      });
      expect(result.results[0]).toMatchObject({
        id: "polling-booth-find",
        score: 1,
      });
      expect(embeddingGenerator).toHaveBeenCalled();
    });

    it("preserves keyword fallback metadata when embeddings are unavailable", async () => {
      const embeddingGenerator = vi.fn(async () => [1, 1, 1]);

      const result = await searchFaq("register to vote", 2, {
        apiKey: "",
        embeddingGenerator,
      });

      expect(result.method).toBe("keyword");
      expect(result.model).toBe("keyword_fallback");
      expect(result.provider).toBe("local_keyword_fallback");
      expect(result.source).toBe("semanticSearch");
      expect(result.fallbackUsed).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);
      expect(embeddingGenerator).not.toHaveBeenCalled();
    });
  });
});
