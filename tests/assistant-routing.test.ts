import { classifyAssistantRoute } from "@/lib/assistant/decision-engine";
import { collectTermMatches } from "@/lib/assistant/routing/fuzzy-match";
import { rankRoutingSignals } from "@/lib/assistant/routing/ranker";
import { normalizePreferredLanguage } from "@/lib/assistant/routing/text-normalization";

describe("assistant routing modules", () => {
  it("keeps fuzzy matching for misspelled election terms", () => {
    expect(collectTermMatches("How do I check affidavt details?", ["affidavit"])).toEqual([
      "affidavit",
    ]);
  });

  it("routes representative questions to the expected deterministic kind", () => {
    expect(
      classifyAssistantRoute({
        contractVersion: "2",
        question: "How do I inspect candidate affidavits?",
        intent: "general",
      }).kind,
    ).toBe("candidate_record");
    expect(
      classifyAssistantRoute({
        contractVersion: "2",
        question: "I heard EVMs are hacked. How can I verify?",
        intent: "general",
      }).kind,
    ).toBe("myth_check");
  });

  it("preserves routing tie-breaks when scores are equal", () => {
    const ranked = rankRoutingSignals([
      { kind: "guide", source: "semantic_question", score: 3 },
      { kind: "timeline", source: "semantic_question", score: 3 },
    ]);

    expect(ranked.kind).toBe("timeline");
    expect(ranked.confidence).toBe(0);
  });

  it("normalizes supported language hints for downstream context", () => {
    expect(normalizePreferredLanguage("hi")).toBe("Hindi");
    expect(normalizePreferredLanguage("Marathi")).toBe("Marathi");
  });
});
