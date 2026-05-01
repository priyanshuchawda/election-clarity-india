import {
  buildDeterministicAssistantDecision,
  classifyAssistantRoute,
} from "@/lib/assistant/decision-engine";

describe("assistant routing behavior", () => {
  it.each([
    ["How do I register and check my name on the voter list?", "eligibility_steps", "guide"],
    ["When did Varanasi vote and when were results counted?", "timeline", "timeline"],
    ["How do I inspect candidate affidavits?", "candidate_record", "candidate_record"],
    ["Is the EVM hacked or is that a rumor?", "myth_check", "myth_check"],
    ["What should I carry on polling day?", "procedural_flow", "scenario"],
  ] as const)("routes %s to %s", (question, kind, mode) => {
    const decision = buildDeterministicAssistantDecision({
      contractVersion: "2",
      question,
      intent: "general",
    });

    expect(decision.kind).toBe(kind);
    expect(decision.mode).toBe(mode);
  });

  it("handles typos in candidate and registration routing signals", () => {
    expect(
      classifyAssistantRoute({
        contractVersion: "2",
        question: "Where can I check canddate affidavt details?",
        intent: "general",
      }).kind,
    ).toBe("candidate_record");
    expect(
      classifyAssistantRoute({
        contractVersion: "2",
        question: "How do I fix my regstration on the electoral roll?",
        intent: "general",
      }).kind,
    ).toBe("eligibility_steps");
  });
});
