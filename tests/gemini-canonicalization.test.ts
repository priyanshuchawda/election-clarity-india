import { canonicalizeGroundedModelResponse } from "@assistant-runtime";
import type { AssistantResponse } from "@/lib/ai/types";

const draftResponse: AssistantResponse = {
  mode: "guide",
  title: "Draft",
  summary: "Draft summary",
  steps: ["Draft step"],
  citations: [{ label: "ECI", url: "https://www.eci.gov.in/" }],
  lastUpdated: "2026-04-21",
  safetyNotice: "Original safety notice",
  usedLiveModel: false,
  runtime: {
    source: "template",
    attemptedModels: [],
  },
};

describe("Gemini response canonicalization", () => {
  it("preserves protected metadata and canonical citations from the draft response", () => {
    const result = canonicalizeGroundedModelResponse(
      JSON.stringify({
        mode: "guide",
        title: "Narrated",
        summary: "Narrated summary",
        steps: ["Narrated step"],
        citations: [{ label: "Changed label", url: "https://www.eci.gov.in/" }],
        lastUpdated: "2099-01-01",
        safetyNotice: "Changed notice",
      }),
      draftResponse,
    );

    expect(result.title).toBe("Narrated");
    expect(result.citations).toEqual(draftResponse.citations);
    expect(result.lastUpdated).toBe(draftResponse.lastUpdated);
    expect(result.safetyNotice).toBe(draftResponse.safetyNotice);
  });

  it("treats model-supplied mode as non-authoritative", () => {
    const result = canonicalizeGroundedModelResponse(
      JSON.stringify({
        mode: "myth_check",
        title: "Narrated",
        summary: "Narrated summary",
        steps: ["Narrated step"],
        citations: [{ label: "Changed label", url: "https://www.eci.gov.in/" }],
        lastUpdated: "2099-01-01",
        safetyNotice: "Changed notice",
      }),
      draftResponse,
    );

    expect(result.mode).toBe(draftResponse.mode);
  });

  it("rejects citations outside retrieved official records", () => {
    expect(() =>
      canonicalizeGroundedModelResponse(
        JSON.stringify({
          mode: "guide",
          title: "Bad",
          summary: "Bad summary",
          steps: ["Bad step"],
          citations: [{ label: "Outside", url: "https://example.com/" }],
          lastUpdated: draftResponse.lastUpdated,
          safetyNotice: draftResponse.safetyNotice,
        }),
        draftResponse,
      ),
    ).toThrow(/outside the retrieved records/);
  });
});
