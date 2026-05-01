import { buildDeterministicAssistantDecision } from "@/lib/assistant/decision-engine";

describe("source confidence behavior", () => {
  it("marks broad guide answers as generic", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "Give me a simple election guide.",
      intent: "guide",
    });

    expect(decision.sourceConfidence.status).toBe("generic");
  });

  it("marks loaded local timeline records as fresh", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "When did Varanasi vote?",
      intent: "timeline",
      timelineContext: {
        stateOrUt: "Uttar Pradesh",
        constituency: "Varanasi",
      },
    });

    expect(decision.sourceConfidence.status).toBe("fresh");
    expect(decision.sourceConfidence.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("marks unsupported local timeline records as unavailable", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "When is polling in Unsupported State?",
      intent: "timeline",
      timelineContext: {
        stateOrUt: "Unsupported State",
      },
    });

    expect(decision.sourceConfidence.status).toBe("unavailable");
    expect(decision.title).toMatch(/no loaded official timeline/i);
  });
});
