import {
  buildDeterministicAssistantDecision,
  classifyAssistantRoute,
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

  it("uses semantic signals when prompts avoid exact routing phrases", () => {
    const classification = classifyAssistantRoute({
      contractVersion: "2",
      question: "I heard a rumor that machines can be hacked. Help me verify it.",
      intent: "general",
    });

    expect(classification.kind).toBe("myth_check");
    expect(classification.signals).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "myth_check",
          source: "semantic_question",
        }),
      ]),
    );
  });

  it("combines timeline context with ambiguous persona prompts", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "What should I do before I go there?",
      timelineContext: {
        phase: "polling",
        stateOrUt: "Maharashtra",
      },
      userConstraints: {
        accessibilityNeeds: ["screen reader"],
        responseStyle: "concise",
      },
    });

    expect(decision.kind).toBe("procedural_flow");
    expect(decision.mode).toBe("scenario");
    expect(decision.summary).toContain("screen reader");
  });

  it("asks for jurisdiction before local polling-location guidance", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "Where is my polling station and how do I get there?",
      intent: "scenario",
    });

    expect(decision.kind).toBe("procedural_flow");
    expect(decision.mode).toBe("scenario");
    expect(decision.title).toContain("jurisdiction");
    expect(decision.steps[0]).toContain("state or UT and constituency");
  });

  it("keeps mode resolution deterministic", () => {
    expect(getAssistantMode("How do I inspect candidate affidavits?")).toBe("candidate_record");
    expect(getAssistantMode("Explain VVPAT in simple words.")).toBe("myth_check");
    expect(getAssistantMode("What stage is the election in?")).toBe("timeline");
  });
});
