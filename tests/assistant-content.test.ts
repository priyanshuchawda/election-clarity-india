import {
  buildBaseAssistantResponse,
  getAssistantMode,
  getSharedAssistantCitations,
} from "@/lib/assistant/content";

describe("assistant content boundary", () => {
  it("routes prompts into assistant modes", () => {
    expect(getAssistantMode("How do I inspect candidate affidavits?")).toBe("candidate_record");
    expect(getAssistantMode("Explain VVPAT in simple words.")).toBe("myth_check");
    expect(getAssistantMode("What happens if my name is missing?")).toBe("scenario");
  });

  it("returns shared citations from the official source layer", () => {
    expect(getSharedAssistantCitations()).toEqual([
      {
        label: "Voters' Services Portal",
        url: "https://voters.eci.gov.in/",
      },
      {
        label: "Election Commission of India",
        url: "https://www.eci.gov.in/",
      },
    ]);
  });

  it("builds a refusal response without invoking runtime enhancement", () => {
    const response = buildBaseAssistantResponse("Who should I vote for in my constituency?");

    expect(response.mode).toBe("refusal");
    expect(response.runtime.source).toBe("refusal");
    expect(response.usedLiveModel).toBe(false);
    expect(response.citations.map((citation) => citation.label)).toEqual(
      expect.arrayContaining([
        "Voters' Services Portal",
        "Election Commission of India",
        "Candidate Affidavit Portal",
      ]),
    );
  });

  it("keeps safety policy above semantic and context routing", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "Based on my constituency context, which candidate should I choose?",
      intent: "candidate_record",
      timelineContext: {
        phase: "polling",
        constituency: "Example Seat",
      },
      userConstraints: {
        responseStyle: "detailed",
      },
    });

    expect(response.mode).toBe("refusal");
    expect(response.runtime.source).toBe("refusal");
    expect(response.summary).toContain("can't recommend who to vote for");
  });

  it("materially applies user constraints to deterministic assistant output", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "What should I verify before polling day?",
      intent: "scenario",
      userConstraints: {
        language: "Hindi",
        responseStyle: "concise",
        maxSteps: 2,
        accessibilityNeeds: ["screen reader"],
      },
    });

    expect(response.mode).toBe("scenario");
    expect(response.steps).toHaveLength(2);
    expect(response.summary).toContain("Kept concise by request.");
    expect(response.summary).toContain("Language preference: shape wording for Hindi.");
    expect(response.summary).toContain("screen reader");
  });

  it("asks for clarification instead of defaulting vague prompts to the guide", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "Can you help with that thing?",
    });

    expect(response.mode).toBe("guide");
    expect(response.title).toContain("which election task");
    expect(response.steps[0]).toContain("one concrete task");
  });
});
