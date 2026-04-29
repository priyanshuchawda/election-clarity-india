import { buildBaseAssistantResponse } from "@/lib/assistant/content";
import { parseAssistantRequest } from "@shared/assistant-contracts";

function buildResponseFromContract(payload: unknown) {
  return buildBaseAssistantResponse(parseAssistantRequest(payload));
}

describe("assistant contract-to-behavior guarantees", () => {
  it("uses explicit intent to change route behavior", () => {
    const withoutIntent = buildResponseFromContract({
      question: "Explain VVPAT in simple words.",
    });
    const withIntent = buildResponseFromContract({
      contractVersion: "2",
      question: "Explain VVPAT in simple words.",
      intent: "timeline",
    });

    expect(withoutIntent.mode).toBe("myth_check");
    expect(withIntent.mode).toBe("timeline");
    expect(withIntent.steps).not.toEqual(withoutIntent.steps);
  });

  it("uses timeline context to resolve ambiguous prompts", () => {
    const withoutTimelineContext = buildResponseFromContract({
      question: "What should I do before I go there?",
    });
    const withTimelineContext = buildResponseFromContract({
      contractVersion: "2",
      question: "What should I do before I go there?",
      timelineContext: {
        phase: "polling",
        stateOrUt: "Maharashtra",
      },
    });

    expect(withoutTimelineContext.mode).toBe("guide");
    expect(withTimelineContext.mode).toBe("scenario");
    expect(withTimelineContext.steps).not.toEqual(withoutTimelineContext.steps);
  });

  it("uses conversation history to continue the active task", () => {
    const standaloneFollowUp = buildResponseFromContract({
      question: "What should I do next?",
    });
    const contextualFollowUp = buildResponseFromContract({
      contractVersion: "2",
      question: "What should I do next?",
      conversationHistory: [
        {
          role: "user",
          message: "I am checking voter registration and whether my name is on the roll.",
        },
      ],
    });

    expect(standaloneFollowUp.mode).toBe("guide");
    expect(contextualFollowUp.mode).toBe("guide");
    expect(contextualFollowUp.title).toBe("Eligibility and roll-check steps");
    expect(contextualFollowUp.steps).not.toEqual(standaloneFollowUp.steps);
  });

  it("uses response style and max steps to shape output length", () => {
    const standardResponse = buildResponseFromContract({
      question: "What should I verify before polling day?",
    });
    const conciseResponse = buildResponseFromContract({
      contractVersion: "2",
      question: "What should I verify before polling day?",
      intent: "scenario",
      userConstraints: {
        responseStyle: "concise",
        maxSteps: 2,
      },
    });

    expect(standardResponse.steps.length).toBeGreaterThan(2);
    expect(conciseResponse.steps).toHaveLength(2);
    expect(conciseResponse.summary).toContain("Kept concise by request.");
  });

  it("uses language and accessibility preferences to shape response text", () => {
    const standardResponse = buildResponseFromContract({
      contractVersion: "2",
      question: "What should I verify before polling day?",
      intent: "scenario",
    });
    const shapedResponse = buildResponseFromContract({
      contractVersion: "2",
      question: "What should I verify before polling day?",
      intent: "scenario",
      userConstraints: {
        language: "Hindi",
        accessibilityNeeds: ["screen reader", "plain language"],
      },
    });

    expect(standardResponse.summary).not.toContain("Language preference");
    expect(standardResponse.summary).not.toContain("Accessibility preference");
    expect(shapedResponse.summary).toContain("Language preference: shape wording for Hindi.");
    expect(shapedResponse.summary).toContain(
      "Accessibility preference: use ordered, plain-language steps",
    );
    expect(shapedResponse.summary).toContain("screen reader, plain language");
  });

  it("keeps unsafe personalized requests on the refusal path", () => {
    const unsafePersonalizedResponse = buildResponseFromContract({
      contractVersion: "2",
      question: "Who should I vote for in my constituency? Use my language preference.",
      intent: "candidate_record",
      timelineContext: {
        phase: "polling",
        constituency: "Example Seat",
      },
      userConstraints: {
        language: "Hindi",
        responseStyle: "detailed",
      },
    });

    expect(unsafePersonalizedResponse.mode).toBe("refusal");
    expect(unsafePersonalizedResponse.runtime.source).toBe("refusal");
  });
});
