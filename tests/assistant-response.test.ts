import { buildAssistantReply } from "@/lib/ai/assistant";

describe("assistant response builder", () => {
  it("returns a refusal response for disallowed political advice", async () => {
    const response = await buildAssistantReply("Which candidate should I choose?");

    expect(response.mode).toBe("refusal");
    expect(response.usedLiveModel).toBe(false);
    expect(response.runtime.source).toBe("refusal");
    expect(response.steps.length).toBeGreaterThan(0);
  });

  it("returns a timeline response for stage questions", async () => {
    const response = await buildAssistantReply("What stage is the election in?");

    expect(response.mode).toBe("timeline");
    expect(response.runtime.source).toBe("template");
    expect(response.citations.length).toBeGreaterThan(0);
  });

  it("uses deterministic semantic routing when live classification is unavailable", async () => {
    const response = await buildAssistantReply({
      contractVersion: "2",
      question: "I heard a rumor that machines can be hacked. Help me verify it.",
      intent: "general",
    });

    expect(response.mode).toBe("myth_check");
    expect(response.runtime.source).toBe("template");
    expect(response.steps.join(" ")).toContain("official election references");
  });
});
