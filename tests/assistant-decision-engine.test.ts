import {
  buildDeterministicAssistantDecision,
  getAssistantMode,
} from "@/lib/assistant/decision-engine";

describe("assistant deterministic decision engine", () => {
  it("builds deterministic timeline guidance from timeline intent", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "What stage is the election in?",
      intent: "timeline",
    });

    expect(decision.mode).toBe("timeline");
    expect(decision.steps.length).toBeGreaterThan(0);
    expect(decision.citations.length).toBeGreaterThan(0);
  });

  it("routes eligibility questions to deterministic eligibility steps", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "1",
      question: "How can I check if I am eligible and in the voter roll?",
    });

    expect(decision.kind).toBe("eligibility_steps");
    expect(decision.mode).toBe("guide");
    expect(decision.steps.length).toBeGreaterThan(0);
  });

  it("routes polling-day problem questions to deterministic procedural flow", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "1",
      question: "What happens if my name is missing on polling day at the booth?",
    });

    expect(decision.kind).toBe("procedural_flow");
    expect(decision.mode).toBe("scenario");
    expect(decision.steps.length).toBeGreaterThan(0);
  });

  it("uses conversation history to resolve ambiguous follow-up questions", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "What should I do next?",
      conversationHistory: [
        {
          role: "user",
          message: "I am checking voter registration and whether my name is on the roll.",
        },
        {
          role: "assistant",
          message: "Use the official voter services and electoral search flows.",
        },
      ],
    });

    expect(decision.kind).toBe("eligibility_steps");
    expect(decision.mode).toBe("guide");
  });

  it("does not let conversation history override a new specific question", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "How do I inspect candidate affidavits?",
      conversationHistory: [
        {
          role: "user",
          message: "I was checking voter registration and whether my name is on the roll.",
        },
      ],
    });

    expect(decision.kind).toBe("candidate_record");
    expect(decision.mode).toBe("candidate_record");
  });

  it("keeps mode resolution deterministic", () => {
    expect(getAssistantMode("How do I inspect candidate affidavits?")).toBe("candidate_record");
    expect(getAssistantMode("Explain VVPAT in simple words.")).toBe("myth_check");
    expect(getAssistantMode("What stage is the election in?")).toBe("timeline");
  });
});
