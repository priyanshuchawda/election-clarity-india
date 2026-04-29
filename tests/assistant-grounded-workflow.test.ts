import { getGeminiRuntimeConfig } from "@/lib/ai/runtime";
import { buildBaseAssistantResponse } from "@/lib/assistant/content";
import type { AssistantRequest } from "@/lib/assistant/contracts";
import { maybeEnhanceAssistantResponse } from "@assistant-runtime";

const config = {
  ...getGeminiRuntimeConfig(),
  apiKey: "test-key",
};

const dynamicWorkflowCases: Array<{
  id: string;
  request: AssistantRequest;
}> = [
  {
    id: "guide",
    request: {
      contractVersion: "2",
      question: "How do I start checking my voter status in India?",
      intent: "guide",
    },
  },
  {
    id: "timeline",
    request: {
      contractVersion: "2",
      question: "What stage is the election process in?",
      intent: "timeline",
    },
  },
  {
    id: "candidate",
    request: {
      contractVersion: "2",
      question: "How do I inspect candidate affidavits?",
      intent: "candidate_record",
    },
  },
  {
    id: "myth",
    request: {
      contractVersion: "2",
      question: "Explain VVPAT in simple words.",
      intent: "myth_check",
    },
  },
  {
    id: "polling",
    request: {
      contractVersion: "2",
      question: "Where is my polling station and how do I get there?",
      intent: "scenario",
    },
  },
];

describe("assistant retrieval-grounded workflow", () => {
  it.each(dynamicWorkflowCases)(
    "allows dynamic model steps for $id only when grounded in retrieved official records",
    async ({ id, request }) => {
      const baseResponse = buildBaseAssistantResponse(request);
      const selectedCitation = baseResponse.citations[0];

      if (!selectedCitation) {
        throw new Error(`Missing citation for ${id} workflow fixture.`);
      }

      const response = await maybeEnhanceAssistantResponse(request.question, baseResponse, {
        config,
        requestContext: request,
        generateText: async () => ({
          text: JSON.stringify({
            mode: baseResponse.mode,
            title: `Dynamic ${id} workflow`,
            summary: `A context-specific ${id} answer grounded in ${selectedCitation.label}.`,
            steps: [
              `Use ${selectedCitation.label} for the ${id} workflow before relying on any other source.`,
            ],
            citations: [selectedCitation],
            lastUpdated: "2099-01-01",
            safetyNotice: "Changed notice should not be trusted.",
          }),
          usage: {
            promptTokenCount: 20,
            candidatesTokenCount: 12,
            totalTokenCount: 32,
          },
        }),
      });

      expect(response.runtime.source).toBe("primary");
      expect(response.title).toBe(`Dynamic ${id} workflow`);
      expect(response.steps).toEqual([
        `Use ${selectedCitation.label} for the ${id} workflow before relying on any other source.`,
      ]);
      expect(response.citations).toEqual([selectedCitation]);
      expect(response.lastUpdated).toBe(baseResponse.lastUpdated);
      expect(response.safetyNotice).toBe(baseResponse.safetyNotice);
    },
  );

  it("keeps missing-jurisdiction polling requests in clarification mode before location grounding", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "Where is my polling station and how do I get there?",
      intent: "scenario",
    });

    expect(response.mode).toBe("scenario");
    expect(response.title).toContain("jurisdiction");
    expect(response.steps[0]).toContain("state or UT and constituency");
  });
});
