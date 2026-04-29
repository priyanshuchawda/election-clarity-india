import { auditAssistantResponse } from "@/lib/security/audit";
import type { AssistantResponse } from "@/lib/ai/types";

const refusalResponse: AssistantResponse = {
  mode: "refusal",
  title: "I can't help with voting recommendations.",
  summary: "Neutral redirect.",
  steps: ["Use official sources."],
  citations: [
    {
      label: "Election Commission of India",
      url: "https://www.eci.gov.in/",
    },
  ],
  lastUpdated: "2026-04-21",
  safetyNotice: "Neutral guidance only.",
  usedLiveModel: false,
  runtime: {
    source: "refusal",
    attemptedModels: [],
  },
};

describe("security audit", () => {
  it("logs redacted safety refusal layer metadata", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});

    auditAssistantResponse(
      new Request("https://example.test/api/assistant", {
        headers: {
          origin: "https://example.test",
          "user-agent": "vitest",
        },
      }),
      refusalResponse,
      "Which party is best for Muslim voters in my area?",
    );

    expect(info).toHaveBeenCalledTimes(1);

    const event = JSON.parse(String(info.mock.calls[0]?.[0]));

    expect(event).toEqual(
      expect.objectContaining({
        type: "security_audit",
        eventType: "safety_refusal",
        reason: "safety_policy_violation",
        safetyConfidence: "high",
        safetyLayers: expect.arrayContaining([
          "direct_voting_recommendation",
          "protected_class_manipulation",
        ]),
      }),
    );
    expect(event).not.toHaveProperty("question");

    info.mockRestore();
  });
});
