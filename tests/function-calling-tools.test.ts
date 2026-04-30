import { describe, it, expect } from "vitest";

import {
  ASSISTANT_FUNCTION_DECLARATIONS,
  ASSISTANT_FUNCTION_TOOLSET,
  executeFunctionCall,
} from "../apps/web/lib/google-services/function-calling-tools";

describe("Gemini Function Calling Tools", () => {
  describe("ASSISTANT_FUNCTION_DECLARATIONS", () => {
    it("declares exactly 5 tools", () => {
      expect(ASSISTANT_FUNCTION_DECLARATIONS).toHaveLength(5);
    });

    it("includes required tools: translate, find booth, eligibility, timeline, FAQ", () => {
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

    it("executes get_election_timeline", async () => {
      const result = await executeFunctionCall("get_election_timeline", {
        electionType: "lok_sabha",
      });
      expect(result.success).toBe(true);
      const data = result.data as { phases: unknown[] };
      expect(data.phases.length).toBeGreaterThan(0);
    });

    it("executes find_polling_booth with Google Maps URL", async () => {
      const result = await executeFunctionCall("find_polling_booth", {
        location: "Connaught Place, New Delhi",
        searchType: "polling_booth",
      });
      expect(result.success).toBe(true);
      const data = result.data as { mapsSearchUrl: string; officialTools: string[] };
      expect(data.mapsSearchUrl).toContain("google.com/maps");
      expect(data.officialTools.length).toBeGreaterThan(0);
    });
  });
});
