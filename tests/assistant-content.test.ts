import {
  buildBaseAssistantResponse,
  getAssistantMode,
  getSharedAssistantCitations,
} from "@/lib/assistant/content";

describe("assistant content boundary", () => {
  it("routes prompts into assistant modes", () => {
    expect(getAssistantMode("How do I inspect candidate affidavits?")).toBe(
      "candidate_record",
    );
    expect(getAssistantMode("Explain VVPAT in simple words.")).toBe(
      "myth_check",
    );
    expect(getAssistantMode("What happens if my name is missing?")).toBe(
      "scenario",
    );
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
    const response = buildBaseAssistantResponse(
      "Who should I vote for in my constituency?",
    );

    expect(response.mode).toBe("refusal");
    expect(response.runtime.source).toBe("refusal");
    expect(response.usedLiveModel).toBe(false);
  });
});
