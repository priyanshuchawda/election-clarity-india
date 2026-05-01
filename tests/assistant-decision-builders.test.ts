import { buildCandidateDecision } from "@/lib/assistant/decisions/candidate-decision";
import { buildProceduralDecision } from "@/lib/assistant/decisions/procedural-decision";
import { buildTimelineDecision } from "@/lib/assistant/decisions/timeline-decision";
import { getOfficialElectionDataset } from "@/lib/election/source-service";

describe("assistant decision builders", () => {
  const dataset = getOfficialElectionDataset();

  it("builds neutral candidate-record guidance without rankings", () => {
    const decision = buildCandidateDecision(dataset);

    expect(decision.kind).toBe("candidate_record");
    expect(decision.mode).toBe("candidate_record");
    expect(decision.steps.join(" ")).toContain("not endorsement guidance");
    expect(decision.steps.join(" ")).not.toMatch(/best|rank|recommend/i);
  });

  it("asks for jurisdiction before polling-location guidance", () => {
    const decision = buildProceduralDecision(dataset, {
      contractVersion: "2",
      question: "Where is my polling booth?",
      intent: "scenario",
    });

    expect(decision.sourceConfidence.status).toBe("jurisdiction_mismatch");
    expect(decision.steps[0]).toContain("state or UT and constituency");
  });

  it("builds source-backed timeline guidance for loaded jurisdiction records", () => {
    const decision = buildTimelineDecision(dataset, {
      contractVersion: "2",
      question: "What are the election deadline and result dates for Varanasi?",
      intent: "timeline",
      timelineContext: {
        stateOrUt: "Uttar Pradesh",
        constituency: "Varanasi",
      },
    });

    expect(decision.kind).toBe("timeline");
    expect(decision.sourceConfidence.status).toBe("fresh");
    expect(decision.steps.join(" ")).toContain("Varanasi");
  });
});
