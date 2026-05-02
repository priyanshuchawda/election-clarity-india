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

  it("routes first-time voter help to eligibility and registration steps", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "I am a first-time voter. What should I do first?",
      intent: "general",
    });

    expect(decision.kind).toBe("eligibility_steps");
    expect(decision.mode).toBe("guide");
    expect(decision.title).toMatch(/eligibility|roll-check/i);
    expect(decision.citations.map((citation) => citation.url)).toEqual(
      expect.arrayContaining(["https://voters.eci.gov.in/"]),
    );
  });

  it("routes voter registration help to official voter-service guidance", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "How do I register as a voter and check the voter list?",
      intent: "guide",
    });

    expect(decision.kind).toBe("eligibility_steps");
    expect(decision.mode).toBe("guide");
    expect(decision.steps.join(" ")).toMatch(/Electoral Search|Voters' Services Portal/i);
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
    expect(classification.topScore).toBeGreaterThan(0);
    expect(classification.signals).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "myth_check",
          source: "semantic_question",
          matched: expect.arrayContaining(["hacked"]),
        }),
      ]),
    );
    expect(classification.explanation).toEqual(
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

  it("routes election office location help to the procedural location path", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "Where is the election office for voter help in Maharashtra?",
      intent: "scenario",
      timelineContext: {
        stateOrUt: "Maharashtra",
        constituency: "Pune",
      },
    });

    expect(decision.kind).toBe("procedural_flow");
    expect(decision.mode).toBe("scenario");
    expect(decision.sourceConfidence.status).toBe("fresh");
  });

  it("routes deadline and election timeline help to timeline records", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "What are the election deadline and result dates for Varanasi?",
      intent: "timeline",
      timelineContext: {
        stateOrUt: "Uttar Pradesh",
        constituency: "Varanasi",
      },
    });

    expect(decision.kind).toBe("timeline");
    expect(decision.mode).toBe("timeline");
    expect(decision.steps.join(" ")).toContain("Varanasi");
  });

  it("routes misspelled candidate questions with fuzzy semantic matching", () => {
    const classification = classifyAssistantRoute({
      contractVersion: "2",
      question: "How do I check canddate affidavt details?",
      intent: "general",
    });

    expect(classification.kind).toBe("candidate_record");
    expect(classification.signals).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "candidate_record",
          source: "semantic_question",
        }),
      ]),
    );
  });

  it("routes multilingual and code-mixed voter questions", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "Mera नाम voter list me hai ya nahi kaise check karu?",
      userConstraints: {
        language: "Hindi",
      },
    });

    expect(decision.kind).toBe("eligibility_steps");
    expect(decision.mode).toBe("guide");
    expect(decision.summary).toContain("Hindi");
  });

  it.each([
    {
      question: "माझे नाव मतदार यादीत आहे का आणि voter ID कसे तपासू?",
      expectedKind: "eligibility_steps",
      expectedMode: "guide",
    },
    {
      question: "নির্বাচনের ফল গণনা কখন হয়?",
      expectedKind: "timeline",
      expectedMode: "timeline",
    },
    {
      question: "என் வாக்குச்சாவடி எங்கே என்று எப்படி தெரிந்து கொள்வது?",
      expectedKind: "procedural_flow",
      expectedMode: "scenario",
    },
    {
      question: "అభ్యర్థి అఫిడవిట్ ఎలా చూడాలి?",
      expectedKind: "candidate_record",
      expectedMode: "candidate_record",
    },
  ] as const)("routes Indian-language query %#", ({ question, expectedKind, expectedMode }) => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question,
      intent: "general",
    });

    expect(decision.kind).toBe(expectedKind);
    expect(decision.mode).toBe(expectedMode);
  });

  it("uses jurisdiction context as an explainable routing signal", () => {
    const classification = classifyAssistantRoute({
      contractVersion: "2",
      question: "Which booth should I prepare for?",
      timelineContext: {
        phase: "polling",
        stateOrUt: "Maharashtra",
        constituency: "Pune",
      },
    });

    expect(classification.kind).toBe("procedural_flow");
    expect(classification.explanation).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "procedural_flow",
          source: "jurisdiction_context",
          matched: expect.arrayContaining(["Pune"]),
        }),
      ]),
    );
  });

  it("asks for clarification when routing confidence is too low", () => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question: "Can you help with that thing we discussed?",
    });

    expect(decision.kind).toBe("clarification");
    expect(decision.mode).toBe("guide");
    expect(decision.title).toContain("which election task");
  });

  it("keeps mode resolution deterministic", () => {
    expect(getAssistantMode("How do I inspect candidate affidavits?")).toBe("candidate_record");
    expect(getAssistantMode("Explain VVPAT in simple words.")).toBe("myth_check");
    expect(getAssistantMode("What stage is the election in?")).toBe("timeline");
  });
});
